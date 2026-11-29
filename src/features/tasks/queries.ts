import { addDays, toCalendarDate } from "@/lib/dates";
import { getWorkspaceData } from "@/features/workspace/queries";
import type { CalendarDate, Member, Project, Task, TaskPriority } from "@/types/domain";

export type TaskRow = {
  task: Task;
  project: Project;
  assignee: Member | null;
  isOverdue: boolean;
};

export type TasksOverview = { today: CalendarDate; rows: TaskRow[] };

/** Done tasks stay visible this long, then leave the working views. */
const DONE_VISIBLE_DAYS = 7;
const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export async function getTasksOverview(): Promise<TasksOverview> {
  const { now, tasks, projects, members } = await getWorkspaceData();
  const today = toCalendarDate(now);
  const since = addDays(today, -DONE_VISIBLE_DAYS);
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const memberById = new Map(members.map((m) => [m.id, m]));

  const rows = tasks
    .filter(
      (t) =>
        t.status !== "done" ||
        (t.completedAt !== null && toCalendarDate(new Date(t.completedAt)) >= since),
    )
    .map((task): TaskRow => {
      const project = projectById.get(task.projectId);
      if (!project) throw new Error(`Unknown project ${task.projectId} on ${task.id}`);
      return {
        task,
        project,
        assignee: task.assigneeId ? (memberById.get(task.assigneeId) ?? null) : null,
        isOverdue: task.status !== "done" && task.dueDate !== null && task.dueDate < today,
      };
    })
    // Earliest deadline first (no deadline last), then most urgent.
    .sort(
      (a, b) =>
        (a.task.dueDate ?? "9999-12-31").localeCompare(b.task.dueDate ?? "9999-12-31") ||
        PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority],
    );

  return { today, rows };
}
