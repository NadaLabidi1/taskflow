import { isOpenProject, isOverdue, projectProgress } from "@/lib/business-rules";
import { getWorkspaceData } from "@/features/workspace/queries";
import { PROJECT_STATUSES, type CalendarDate, type Member, type Project, type ProjectStatus } from "@/types/domain";

export type ProjectSummary = {
  project: Project;
  /** Null if the owner has left the workspace. */
  owner: Member | null;
  /** Everyone with a task on the project, owner first. */
  team: Member[];
  totalTasks: number;
  doneTasks: number;
  openTasks: number;
  overdueTasks: number;
  /** 0–1 */
  progress: number;
};

export type ProjectsOverview = {
  today: CalendarDate;
  summaries: ProjectSummary[];
  countByStatus: Record<ProjectStatus | "all", number>;
};

export async function getProjectsOverview(): Promise<ProjectsOverview> {
  const { today, projects, tasks, members } = await getWorkspaceData();
  const memberById = new Map(members.map((m) => [m.id, m]));

  const summaries = projects
    .map((project): ProjectSummary => {
      const own = tasks.filter((t) => t.projectId === project.id);
      const { total, done, progress } = projectProgress(project.id, tasks);
      const owner = project.ownerId ? (memberById.get(project.ownerId) ?? null) : null;
      const teamIds = new Set([
        ...(owner ? [owner.id] : []),
        ...own.flatMap((t) => (t.assigneeId ? [t.assigneeId] : [])),
      ]);
      return {
        project,
        owner,
        team: [...teamIds].flatMap((id) => memberById.get(id) ?? []),
        totalTasks: total,
        doneTasks: done,
        openTasks: total - done,
        overdueTasks: own.filter((t) => isOverdue(t, today)).length,
        progress,
      };
    })
    // Projects with work left first, then by nearest deadline (none last).
    .sort(
      (a, b) =>
        Number(!isOpenProject(a.project)) - Number(!isOpenProject(b.project)) ||
        (a.project.dueDate ?? "9999-12-31").localeCompare(b.project.dueDate ?? "9999-12-31"),
    );

  const countByStatus = Object.fromEntries([
    ["all", projects.length],
    ...PROJECT_STATUSES.map((status) => [status, projects.filter((p) => p.status === status).length]),
  ]) as ProjectsOverview["countByStatus"];

  return { today, summaries, countByStatus };
}
