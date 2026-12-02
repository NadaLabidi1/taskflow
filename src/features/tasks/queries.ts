import "server-only";

import { toRows, type TaskRow } from "@/features/tasks/rows";
import { isCompleted, tasksInUnarchivedProjects } from "@/lib/business-rules";
import { addDays, toCalendarDate } from "@/lib/dates";
import { requireSession } from "@/lib/auth/session";
import { getWorkspaceData } from "@/features/workspace/queries";
import type { CalendarDate } from "@/types/domain";

export type { TaskRow };

export type TasksOverview = { today: CalendarDate; rows: TaskRow[] };

/** Done tasks stay visible this long on the Tasks page, then leave the working views. */
const DONE_VISIBLE_DAYS = 7;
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
