import { initialsOf } from "@/lib/auth/initials";
import type { Tables } from "@/types/database.types";
import type { ActivityEvent, CalendarDate, Comment, Member, Notification, Project, Task, WorkspaceRole } from "@/types/domain";

// Database rows (snake_case, generated types) → domain types (camelCase,
// hand-written). This is the only file that knows both shapes: components
// and business rules never see a database row, so a column rename touches
// this file and nothing else.

/** Postgres `date` columns arrive as "YYYY-MM-DD" strings. */
const toCalendarDate = (value: string | null) => value as CalendarDate | null;

export type MemberRow = Pick<Tables<"workspace_members">, "user_id" | "role"> & {
  profile: Pick<Tables<"profiles">, "full_name" | "email" | "job_title" | "avatar_url"> | null;
};

export function toMember(row: MemberRow): Member {
  // The profile can only be missing if RLS hid it, which would be a bug:
  // fall back to something readable rather than crash the page.
  const fullName = row.profile?.full_name ?? "";
  const email = row.profile?.email ?? "";
  return {
    id: row.user_id,
    name: fullName || email || "Unknown member",
    email,
    jobTitle: row.profile?.job_title ?? null,
    role: row.role satisfies WorkspaceRole,
    avatarUrl: row.profile?.avatar_url ?? null,
    initials: initialsOf(fullName, email || "??"),
  };
}

export type ProjectRow = Pick<
  Tables<"projects">,
  | "id"
  | "name"
  | "description"
  | "client_name"
  | "status"
  | "start_date"
  | "due_date"
  | "owner_id"
  | "color"
  | "created_at"
  | "updated_at"
>;

export function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    clientName: row.client_name,
    status: row.status,
    startDate: toCalendarDate(row.start_date),
    dueDate: toCalendarDate(row.due_date),
    ownerId: row.owner_id,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export type TaskRow = Pick<
  Tables<"tasks">,
  | "id"
  | "title"
  | "description"
  | "project_id"
  | "assignee_id"
  | "created_by"
  | "status"
  | "priority"
  | "due_date"
  | "created_at"
  | "updated_at"
  | "completed_at"
>;

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    projectId: row.project_id,
    assigneeId: row.assignee_id,
    createdById: row.created_by,
    status: row.status,
    priority: row.priority,
    dueDate: toCalendarDate(row.due_date),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
  };
}

export type ActivityRow = Pick<
  Tables<"activities">,
  "id" | "actor_id" | "action" | "entity_type" | "entity_id" | "project_id" | "task_id" | "description" | "created_at"
>;

export function toActivity(row: ActivityRow): ActivityEvent {
  return {
    id: row.id,
    actorId: row.actor_id,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    projectId: row.project_id,
    taskId: row.task_id,
    description: row.description,
    createdAt: row.created_at,
  };
}

export type CommentRow = Pick<Tables<"task_comments">, "id" | "task_id" | "user_id" | "content" | "created_at" | "updated_at">;

export function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    taskId: row.task_id,
    authorId: row.user_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export type NotificationRow = Pick<
  Tables<"notifications">,
  "id" | "type" | "title" | "message" | "entity_type" | "entity_id" | "read_at" | "created_at"
>;

export function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    entityType: row.entity_type,
    entityId: row.entity_id,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

/** Where a notification leads (NOTIF-04), or null if it isn't about a page. */
export function notificationHref(n: Pick<Notification, "entityType" | "entityId">): string | null {
  if (!n.entityId) return null;
  if (n.entityType === "task") return `/tasks/${n.entityId}`;
  if (n.entityType === "project") return `/projects/${n.entityId}`;
  return null;
}

// Column lists for the queries, kept next to the types they must match.
export const MEMBER_COLUMNS = "user_id, role, profile:profiles (full_name, email, job_title, avatar_url)";
export const PROJECT_COLUMNS =
  "id, name, description, client_name, status, start_date, due_date, owner_id, color, created_at, updated_at";
export const TASK_COLUMNS =
  "id, title, description, project_id, assignee_id, created_by, status, priority, due_date, created_at, updated_at, completed_at";
export const ACTIVITY_COLUMNS =
  "id, actor_id, action, entity_type, entity_id, project_id, task_id, description, created_at";
export const COMMENT_COLUMNS = "id, task_id, user_id, content, created_at, updated_at";
export const NOTIFICATION_COLUMNS = "id, type, title, message, entity_type, entity_id, read_at, created_at";
