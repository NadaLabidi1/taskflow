import { toCalendarDate } from "@/lib/dates";
import { getWorkspaceData } from "@/features/workspace/queries";
import type { CalendarDate, Member, Project, ProjectStatus } from "@/types/domain";

export type ProjectSummary = {
  project: Project;
  owner: Member;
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
  const { now, projects, tasks, members } = await getWorkspaceData();
  const today = toCalendarDate(now);
  const memberById = new Map(members.map((m) => [m.id, m]));

  const summaries = projects
    .map((project): ProjectSummary => {
      const own = tasks.filter((t) => t.projectId === project.id);
      const done = own.filter((t) => t.status === "done").length;
      const owner = memberById.get(project.ownerId);
      if (!owner) throw new Error(`Unknown owner ${project.ownerId} on ${project.id}`);
      const teamIds = new Set([owner.id, ...own.flatMap((t) => (t.assigneeId ? [t.assigneeId] : []))]);
      return {
        project,
        owner,
        team: [...teamIds].flatMap((id) => memberById.get(id) ?? []),
        totalTasks: own.length,
        doneTasks: done,
        openTasks: own.length - done,
        overdueTasks: own.filter((t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today).length,
        progress: own.length === 0 ? 0 : done / own.length,
      };
    })
    // Active work first, then by nearest deadline.
    .sort(
      (a, b) =>
        Number(a.project.status === "completed") - Number(b.project.status === "completed") ||
        a.project.dueDate.localeCompare(b.project.dueDate),
    );

  const count = (status: ProjectStatus) => projects.filter((p) => p.status === status).length;
  return {
    today,
    summaries,
    countByStatus: {
      all: projects.length,
      active: count("active"),
      on_hold: count("on_hold"),
      completed: count("completed"),
    },
  };
}
