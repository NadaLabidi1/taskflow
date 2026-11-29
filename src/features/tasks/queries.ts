import { isCompleted, isOverdue, isUpcoming, tasksInUnarchivedProjects } from "@/lib/business-rules";
import { addDays, toCalendarDate } from "@/lib/dates";
import { requireSession } from "@/lib/auth/session";
import { getWorkspaceData, type WorkspaceData } from "@/features/workspace/queries";
import type { CalendarDate, Member, Project, Task, TaskPriority } from "@/types/domain";

export type TaskRow = {
  task: Task;
  project: Project;
  assignee: Member | null;
  isOverdue: boolean;
  isUpcoming: boolean;
};

export type TasksOverview = { today: CalendarDate; rows: TaskRow[] };

/** Done tasks stay visible this long on the Tasks page, then leave the working views. */
const DONE_VISIBLE_DAYS = 7;
const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

/** Joins tasks to their project and assignee, adds rule flags, sorts by deadline. */
function toRows(tasks: Task[], { projects, members, today }: WorkspaceData): TaskRow[] {
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const memberById = new Map(members.map((m) => [m.id, m]));

  return (
    tasks
      .map((task): TaskRow => {
        const project = projectById.get(task.projectId);
        if (!project) throw new Error(`Unknown project ${task.projectId} on ${task.id}`);
        return {
          task,
          project,
          assignee: task.assigneeId ? (memberById.get(task.assigneeId) ?? null) : null,
          isOverdue: isOverdue(task, today),
          isUpcoming: isUpcoming(task, today),
        };
      })
      // Earliest deadline first (no deadline last), then most urgent.
      .sort(
        (a, b) =>
          (a.task.dueDate ?? "9999-12-31").localeCompare(b.task.dueDate ?? "9999-12-31") ||
          PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority],
      )
  );
}

/** Workspace tasks for the Tasks page: open work plus the last week's completions. */
export async function getTasksOverview(): Promise<TasksOverview> {
  const data = await getWorkspaceData();
  const since = addDays(data.today, -DONE_VISIBLE_DAYS);
  const visible = tasksInUnarchivedProjects(data.tasks, data.projects).filter(
    (t) =>
      !isCompleted(t) ||
      (t.completedAt !== null && toCalendarDate(new Date(t.completedAt), data.timeZone) >= since),
  );
  return { today: data.today, rows: toRows(visible, data) };
}

/** Every task assigned to the signed-in user, done ones included (MYTASK-01). */
export async function getMyTasks(): Promise<TasksOverview> {
  const data = await getWorkspaceData();
  const { id } = (await requireSession()).user;
  const mine = tasksInUnarchivedProjects(data.tasks, data.projects).filter((t) => t.assigneeId === id);
  return { today: data.today, rows: toRows(mine, data) };
}
