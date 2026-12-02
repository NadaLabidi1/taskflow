// Core domain types shared across features, aligned with PRD §9 and §12.
// In M5 the Supabase schema mirrors these; mappers turn DB rows (snake_case)
// into these shapes, so components never depend on the database directly.

/** A calendar date with no time or timezone, e.g. "2026-12-03". Used for
 *  deadlines: a task due "Dec 3" is due Dec 3 everywhere in the world. */
export type CalendarDate = `${number}-${number}-${number}`;

/** A precise moment in time, ISO 8601 with timezone, e.g. "2026-11-29T14:05:00.000Z".
 *  Used for events (created, completed, activity). */
export type Timestamp = string;

// ── Workspace & members ──────────────────────────────────────────────────────

export type Workspace = {
  id: string;
  name: string;
  /** A visitor's private copy of Pixel Studio ("Try the demo"), deleted after 24 hours. */
  isDemo: boolean;
};

/** Permission level inside a workspace (PRD §9.2). Not a job title. */
export const WORKSPACE_ROLES = ["owner", "admin", "member"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

/** A person in the workspace: their profile plus their membership. */
export type Member = {
  id: string;
  name: string;
  email: string;
  /** What they do, e.g. "Designer". Free text, shown under the name. */
  jobTitle: string | null;
  role: WorkspaceRole;
  avatarUrl: string | null;
  /** Two-letter initials for avatar fallbacks. */
  initials: string;
};

// ── Projects ─────────────────────────────────────────────────────────────────

export const PROJECT_STATUSES = ["planning", "active", "on_hold", "completed", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/** A fixed palette: stored as a key, rendered with theme-aware classes. */
export const PROJECT_COLORS = ["blue", "green", "amber", "rose", "violet", "slate"] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export type Project = {
  id: string;
  name: string;
  description: string | null;
  /** The agency's client, e.g. "Northwind Coffee Co.". Not in the PRD schema; added for agencies. */
  clientName: string | null;
  status: ProjectStatus;
  startDate: CalendarDate | null;
  /** Never before `startDate` (PROJ-03). */
  dueDate: CalendarDate | null;
  /** Null if the owner left the workspace. */
  ownerId: Member["id"] | null;
  color: ProjectColor | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

// ── Tasks ────────────────────────────────────────────────────────────────────

export const TASK_STATUSES = ["todo", "in_progress", "in_review", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export type Task = {
  id: string;
  title: string;
  description: string | null;
  projectId: Project["id"];
  assigneeId: Member["id"] | null;
  createdById: Member["id"] | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: CalendarDate | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  /** Set exactly when status is "done" (enforced by the database in M5). */
  completedAt: Timestamp | null;
};

// ── Comments (PRD §9.11) ─────────────────────────────────────────────────────

export type Comment = {
  id: string;
  taskId: Task["id"];
  /** Null if the author's account was deleted. */
  authorId: Member["id"] | null;
  content: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

// ── Activity (PRD §9.12) ─────────────────────────────────────────────────────

export const ACTIVITY_ACTIONS = [
  "project_created",
  "project_updated",
  "project_archived",
  "task_created",
  "task_updated",
  "task_completed",
  "task_assigned",
  "task_status_changed",
  "task_deadline_changed",
  "comment_added",
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export type ActivityEntityType = "project" | "task" | "comment";

export type ActivityEvent = {
  id: string;
  /** Null if the person who acted has left the workspace. */
  actorId: Member["id"] | null;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  /** The project the event belongs to, for project activity feeds. The
   *  project may since have been deleted: history outlives its subject. */
  projectId: Project["id"] | null;
  /** The task involved, if any (tasks and their comments). May be deleted too. */
  taskId: Task["id"] | null;
  /** Snapshot written at the time ("Completed task “Logo concepts”"), still
   *  meaningful after the task is renamed or deleted. */
  description: string;
  createdAt: Timestamp;
};

// ── Notifications (PRD §9.13) ────────────────────────────────────────────────

export const NOTIFICATION_TYPES = ["task_assigned", "task_due_soon", "task_overdue", "task_status_changed"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType: ActivityEntityType | null;
  entityId: string | null;
  /** Null while unread. */
  readAt: Timestamp | null;
  createdAt: Timestamp;
};
