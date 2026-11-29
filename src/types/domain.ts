// Core domain types shared across features. In Phase 6 these will mirror the
// Supabase schema (and can be generated from it).

/** A calendar date with no time or timezone, e.g. "2026-12-03". Used for
 *  deadlines: a task due "Dec 3" is due Dec 3 everywhere in the world. */
export type CalendarDate = `${number}-${number}-${number}`;

/** A precise moment in time, ISO 8601 with timezone, e.g. "2026-11-29T14:05:00.000Z".
 *  Used for events (created, completed, activity). */
export type Timestamp = string;

export type Member = {
  id: string;
  name: string;
  role: string;
  /** Two-letter initials for avatar fallbacks. */
  initials: string;
};

export const PROJECT_STATUSES = ["active", "on_hold", "completed"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export type Project = {
  id: string;
  name: string;
  client: string;
  status: ProjectStatus;
  dueDate: CalendarDate;
  ownerId: Member["id"];
};

export const TASK_STATUSES = ["todo", "in_progress", "in_review", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export type Task = {
  id: string;
  title: string;
  projectId: Project["id"];
  assigneeId: Member["id"] | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: CalendarDate | null;
  createdAt: Timestamp;
  /** Set only when status is "done". */
  completedAt: Timestamp | null;
};

export type ActivityEvent = {
  id: string;
  actorId: Member["id"];
  type: "task_completed" | "task_created" | "task_assigned" | "comment_added" | "project_created";
  taskId?: Task["id"];
  projectId: Project["id"];
  at: Timestamp;
};
