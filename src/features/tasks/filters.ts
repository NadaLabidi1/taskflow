import type { TaskRow } from "@/features/tasks/rows";
import { isCompleted } from "@/lib/business-rules";
import { TASK_PRIORITIES, TASK_STATUSES, type CalendarDate, type TaskPriority, type TaskStatus } from "@/types/domain";

// Search, filters and sorting for the Tasks page (PRD §9.6, §9.9), kept in
// the URL like the project filters. Parsing treats the URL as untrusted.

export const DUE_FILTERS = ["any", "overdue", "today", "week", "none"] as const;
export type DueFilter = (typeof DUE_FILTERS)[number];

export const TASK_SORTS = ["due", "priority", "created", "title"] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

export const TASK_VIEWS = ["list", "board"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

export type TaskFilters = {
  q: string;
  status: TaskStatus | "all";
  priority: TaskPriority | "all";
  /** "all", "me", "none" (unassigned) or a member id. */
  assignee: string;
  /** "all" or a project id. */
  project: string;
  due: DueFilter;
  sort: TaskSort;
  view: TaskView;
};

export const DEFAULT_TASK_FILTERS: TaskFilters = {
  q: "",
  status: "all",
  priority: "all",
  assignee: "all",
  project: "all",
  due: "any",
  sort: "due",
  view: "list",
};

type SearchParams = Record<string, string | string[] | undefined>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const oneOf = <T extends string>(value: string, allowed: readonly T[], fallback: T): T =>
  (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

export function parseTaskFilters(params: SearchParams): TaskFilters {
  const assignee = first(params.assignee);
  const project = first(params.project);
  return {
    q: first(params.q).trim().slice(0, 100),
    status: oneOf(first(params.status), ["all", ...TASK_STATUSES], "all"),
    priority: oneOf(first(params.priority), ["all", ...TASK_PRIORITIES], "all"),
    assignee: assignee === "me" || assignee === "none" || UUID.test(assignee) ? assignee : "all",
    project: UUID.test(project) ? project : "all",
    due: oneOf(first(params.due), DUE_FILTERS, "any"),
    sort: oneOf(first(params.sort), TASK_SORTS, "due"),
    view: oneOf(first(params.view), TASK_VIEWS, "list"),
  };
}

export function taskFiltersToSearch(filters: TaskFilters): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_TASK_FILTERS) as (keyof TaskFilters)[]) {
    if (filters[key] !== DEFAULT_TASK_FILTERS[key]) params.set(key, filters[key]);
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** Anything narrowing or reordering the list (the view mode doesn't count). */
export function hasActiveTaskFilters(filters: TaskFilters): boolean {
  return (Object.keys(DEFAULT_TASK_FILTERS) as (keyof TaskFilters)[]).some(
    (key) => key !== "view" && filters[key] !== DEFAULT_TASK_FILTERS[key],
  );
}

const PRIORITY_RANK: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
const NO_DATE = "9999-12-31";
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

const COMPARE: Record<TaskSort, (a: TaskRow, b: TaskRow) => number> = {
  due: (a, b) => (a.task.dueDate ?? NO_DATE).localeCompare(b.task.dueDate ?? NO_DATE),
  priority: (a, b) => PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority],
  created: (a, b) => b.task.createdAt.localeCompare(a.task.createdAt), // newest first
  title: (a, b) => collator.compare(a.task.title, b.task.title),
};

/** Tie-breaks so the order is stable: deadline, then urgency, then title. */
const TIEBREAK = (a: TaskRow, b: TaskRow) =>
  COMPARE.due(a, b) || COMPARE.priority(a, b) || COMPARE.title(a, b);

function matchesDue(row: TaskRow, due: DueFilter, today: CalendarDate): boolean {
  switch (due) {
    case "any":
      return true;
    case "overdue":
      return row.isOverdue;
    case "today":
      return !isCompleted(row.task) && row.task.dueDate === today;
    case "week":
      return row.isUpcoming; // PRD: today through the next 7 days
    case "none":
      return row.task.dueDate === null;
  }
}

/**
 * Applies every filter together (SEARCH-01) and sorts. `currentUserId`
 * resolves "assigned to me". Doesn't mutate its input.
 */
export function applyTaskFilters(
  rows: TaskRow[],
  filters: TaskFilters,
  { today, currentUserId }: { today: CalendarDate; currentUserId: string },
): TaskRow[] {
  const needle = filters.q.toLocaleLowerCase();
  const assignee = filters.assignee === "me" ? currentUserId : filters.assignee;

  return rows
    .filter((r) => filters.status === "all" || r.task.status === filters.status)
    .filter((r) => filters.priority === "all" || r.task.priority === filters.priority)
    .filter((r) =>
      assignee === "all" ? true : assignee === "none" ? r.task.assigneeId === null : r.task.assigneeId === assignee,
    )
    .filter((r) => filters.project === "all" || r.task.projectId === filters.project)
    .filter((r) => matchesDue(r, filters.due, today))
    .filter((r) => !needle || r.task.title.toLocaleLowerCase().includes(needle)) // TASK-12
    .toSorted((a, b) => COMPARE[filters.sort](a, b) || TIEBREAK(a, b));
}
