import type { TaskRow } from "@/features/tasks/rows";
import { isCompleted } from "@/lib/business-rules";
import type { CalendarDate } from "@/types/domain";

// The My Tasks views (PRD §9.8): one predicate each, so the tab counts and
// the list can never disagree. In the URL as ?show=… (?view= belongs to the
// shared task toolbar).

export const MY_TASK_VIEWS = {
  all: { label: "All", empty: "Nothing is assigned to you." },
  today: { label: "Today", empty: "Nothing due today." },
  upcoming: { label: "Upcoming", empty: "Nothing due in the next 7 days." },
  overdue: { label: "Overdue", empty: "No overdue tasks. Nice." },
  completed: { label: "Completed", empty: "No completed tasks yet." },
} as const;

export type MyTaskView = keyof typeof MY_TASK_VIEWS;
export const MY_TASK_VIEW_KEYS = Object.keys(MY_TASK_VIEWS) as MyTaskView[];

export function parseMyTaskView(value: string | string[] | undefined): MyTaskView {
  const v = Array.isArray(value) ? value[0] : value;
  return v !== undefined && Object.hasOwn(MY_TASK_VIEWS, v) ? (v as MyTaskView) : "all";
}

export function inMyTaskView(row: TaskRow, view: MyTaskView, today: CalendarDate): boolean {
  switch (view) {
    case "all":
      return true;
    case "today":
      return !isCompleted(row.task) && row.task.dueDate === today;
    case "upcoming":
      return row.isUpcoming; // today through the next 7 days, not done
    case "overdue":
      return row.isOverdue; // MYTASK-03
    case "completed":
      return isCompleted(row.task);
  }
}
