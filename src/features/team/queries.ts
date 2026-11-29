import { daysBetween, toCalendarDate } from "@/lib/dates";
import { getWorkspaceData } from "@/features/workspace/queries";
import type { Member, Project } from "@/types/domain";

export type MemberWorkload = {
  member: Member;
  openTasks: number;
  overdueTasks: number;
  completedLast7Days: number;
  projects: Project[];
  /** Open tasks relative to the busiest member, 0–1. */
  relativeLoad: number;
};

export async function getTeamOverview(): Promise<MemberWorkload[]> {
  const { now, members, tasks, projects } = await getWorkspaceData();
  const today = toCalendarDate(now);
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const rows = members.map((member) => {
    const own = tasks.filter((t) => t.assigneeId === member.id);
    const open = own.filter((t) => t.status !== "done");
    const projectIds = new Set(open.map((t) => t.projectId));
    return {
      member,
      openTasks: open.length,
      overdueTasks: open.filter((t) => t.dueDate !== null && t.dueDate < today).length,
      completedLast7Days: own.filter(
        (t) => t.completedAt !== null && daysBetween(toCalendarDate(new Date(t.completedAt)), today) < 7,
      ).length,
      projects: [...projectIds].flatMap((id) => projectById.get(id) ?? []),
    };
  });

  const busiest = Math.max(1, ...rows.map((r) => r.openTasks));
  return rows
    .map((r) => ({ ...r, relativeLoad: r.openTasks / busiest }))
    .sort((a, b) => b.openTasks - a.openTasks);
}
