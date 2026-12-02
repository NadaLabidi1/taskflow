import type { TaskRow } from "@/features/tasks/rows";
import { isCompleted } from "@/lib/business-rules";
import { TASK_STATUSES, type TaskStatus } from "@/types/domain";

// Pure Kanban logic (PRD §9.7), kept out of the component so it can be tested.

/** KAN-01: every task in exactly one column, columns in workflow order. */
export function groupByStatus(rows: TaskRow[]): Record<TaskStatus, TaskRow[]> {
  const columns = Object.fromEntries(TASK_STATUSES.map((s) => [s, [] as TaskRow[]])) as Record<TaskStatus, TaskRow[]>;
  for (const row of rows) columns[row.task.status].push(row);
  return columns;
}

/**
 * The board as it should look right after a move, before the server answers
 * (optimistic UI). Also clears the overdue flag when a task moves to Done,
 * since a done task is never overdue (PRD §13).
 */
export function moveTask(rows: TaskRow[], taskId: string, status: TaskStatus): TaskRow[] {
  return rows.map((row) => {
    if (row.task.id !== taskId || row.task.status === status) return row;
    const task = { ...row.task, status };
    return { ...row, task, isOverdue: row.isOverdue && !isCompleted(task) };
  });
}

/** A drop target id → a status, or null if it isn't one (e.g. dropped outside). */
export function statusFromDropTarget(id: unknown): TaskStatus | null {
  return typeof id === "string" && (TASK_STATUSES as readonly string[]).includes(id) ? (id as TaskStatus) : null;
}
