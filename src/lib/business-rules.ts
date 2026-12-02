import { addDays } from "@/lib/dates";
import type { CalendarDate, Project, ProjectStatus, Task } from "@/types/domain";

// The PRD's business rules (§13) and analytics definitions (§14), in one place.
// Pure functions: no I/O, no clock (callers pass `today`). Every page and metric
// uses these, so a rule is defined once and tested once (business-rules.test.ts).

/** "Upcoming" means due within this many days from today (PRD §13). */
export const UPCOMING_WINDOW_DAYS = 7;

/** Status Done means completed; nothing else does. */
export function isCompleted(task: Pick<Task, "status">): boolean {
  return task.status === "done";
}

/** Has a due date, that date is before today, and the task is not Done. */
export function isOverdue(task: Pick<Task, "status" | "dueDate">, today: CalendarDate): boolean {
  // YYYY-MM-DD strings compare correctly as text.
  return !isCompleted(task) && task.dueDate !== null && task.dueDate < today;
}

/** Not Done, due between today and today + 7 (inclusive). Overdue tasks are not upcoming. */
export function isUpcoming(task: Pick<Task, "status" | "dueDate">, today: CalendarDate): boolean {
  if (isCompleted(task) || task.dueDate === null) return false;
  return task.dueDate >= today && task.dueDate <= addDays(today, UPCOMING_WINDOW_DAYS);
}

/** Completed ÷ total, as 0–1. Zero tasks means 0, never NaN. */
export function completionRate(tasks: Pick<Task, "status">[]): number {
  if (tasks.length === 0) return 0;
  return tasks.filter(isCompleted).length / tasks.length;
}

export type Progress = { total: number; done: number; /** 0–1 */ progress: number };

/** A project's progress from its own tasks (PRD §13 "Project progress"). */
export function projectProgress(
  projectId: Project["id"],
  tasks: Pick<Task, "projectId" | "status">[],
): Progress {
  const own = tasks.filter((t) => t.projectId === projectId);
  return {
    total: own.length,
    done: own.filter(isCompleted).length,
    progress: completionRate(own),
  };
}

/** Only status Active counts as an active project (PRD §14). */
export function isActiveProject(project: Pick<Project, "status">): boolean {
  return project.status === "active";
}

/** Statuses where a project's work is finished or put away. */
const CLOSED_PROJECT_STATUSES: readonly ProjectStatus[] = ["completed", "archived"];

/** Still has work to do: planning, active or on hold. */
export function isOpenProject(project: Pick<Project, "status">): boolean {
  return !CLOSED_PROJECT_STATUSES.includes(project.status);
}

/**
 * Tasks that count in workspace-wide metrics: everything except tasks of
 * archived projects. Archiving is "put away" — its tasks leave the dashboard
 * and working views, but stay on the project itself.
 */
export function tasksInUnarchivedProjects<T extends Pick<Task, "projectId">>(
  tasks: T[],
  projects: Pick<Project, "id" | "status">[],
): T[] {
  const archived = new Set(projects.filter((p) => p.status === "archived").map((p) => p.id));
  return tasks.filter((t) => !archived.has(t.projectId));
}
