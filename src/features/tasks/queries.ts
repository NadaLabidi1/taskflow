import "server-only";

import { notFound } from "next/navigation";
import * as z from "zod";

import { toRows, type TaskRow } from "@/features/tasks/rows";
import { isCompleted, tasksInUnarchivedProjects } from "@/lib/business-rules";
import { addDays, toCalendarDate } from "@/lib/dates";
import { requireSession } from "@/lib/auth/session";
import { ACTIVITY_COLUMNS, COMMENT_COLUMNS, toActivity, toComment } from "@/features/workspace/mappers";
import { getWorkspaceData } from "@/features/workspace/queries";
import { createClient } from "@/lib/supabase/server";
import type { ActivityEvent, CalendarDate, Comment, Member, Project } from "@/types/domain";

export type { TaskRow };

export type TasksOverview = { today: CalendarDate; rows: TaskRow[] };

export type TasksPageData = TasksOverview & {
  /** Ids of done tasks completed more than a week ago: hidden unless the
   *  user filters on "Done", so the working list stays about current work. */
  staleDoneIds: Set<string>;
  members: Member[];
  projectOptions: Pick<Project, "id" | "name">[];
  currentUserId: string;
};

/** Done tasks stay in the default view this long, then only show under "Done". */
export const DONE_VISIBLE_DAYS = 7;

/** Every task in the workspace's unarchived projects, for the Tasks page. */
export async function getTasksPageData(): Promise<TasksPageData> {
  const [data, { user }] = await Promise.all([getWorkspaceData(), requireSession()]);
  const since = addDays(data.today, -DONE_VISIBLE_DAYS);
  const tasks = tasksInUnarchivedProjects(data.tasks, data.projects);
  const staleDoneIds = new Set(
    tasks
      .filter(
        (t) => isCompleted(t) && t.completedAt !== null && toCalendarDate(new Date(t.completedAt), data.timeZone) < since,
      )
      .map((t) => t.id),
  );
  return {
    today: data.today,
    rows: toRows(tasks, data),
    staleDoneIds,
    members: data.members,
    projectOptions: projectOptionsFor(data.projects),
    currentUserId: user.id,
  };
}

export type MyTasksPageData = TasksOverview & {
  projectOptions: Pick<Project, "id" | "name">[];
  members: Member[];
  currentUserId: string;
};

/** Every task assigned to the signed-in user, done ones included (MYTASK-01). */
export async function getMyTasksPageData(): Promise<MyTasksPageData> {
  const [data, { user }] = await Promise.all([getWorkspaceData(), requireSession()]);
  const mine = tasksInUnarchivedProjects(data.tasks, data.projects).filter((t) => t.assigneeId === user.id);
  return {
    today: data.today,
    rows: toRows(mine, data),
    projectOptions: projectOptionsFor(data.projects),
    members: data.members,
    currentUserId: user.id,
  };
}

// ── Task detail ──────────────────────────────────────────────────────────────

export type TaskDetail = {
  today: CalendarDate;
  now: Date;
  row: TaskRow;
  creator: Member | null;
  /** This task's history, newest first. */
  activity: { event: ActivityEvent; actor: Member | null }[];
  /** The comment thread, oldest first (COMMENT-04). */
  comments: { comment: Comment; author: Member | null; canDelete: boolean }[];
  /** Projects a task can be moved to (not archived, plus its current one). */
  projectOptions: Pick<Project, "id" | "name">[];
  members: Member[];
  /** UI hint only; the delete action re-checks. Creator, owner or admin. */
  canDelete: boolean;
};

const TASK_ACTIVITY_LIMIT = 20;

/** Projects new or edited tasks can be filed under: everything not archived. */
export function projectOptionsFor(projects: Project[], includeId?: string): Pick<Project, "id" | "name">[] {
  return projects
    .filter((p) => p.status !== "archived" || p.id === includeId)
    .map(({ id, name }) => ({ id, name }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

/** One task, or the 404 page (another workspace's task is a 404 too). */
export async function getTaskDetail(id: string): Promise<TaskDetail> {
  if (!z.uuid().safeParse(id).success) notFound();
  // The task's own history and comments only need the workspace id, which the
  // session already has: fetch them alongside the workspace data, not after.
  const { user, workspace } = await requireSession();
  const supabase = await createClient();
  const [data, { data: rows, error }, { data: commentRows, error: commentError }] = await Promise.all([
    getWorkspaceData(),
    supabase
      .from("activities")
      .select(ACTIVITY_COLUMNS)
      .eq("workspace_id", workspace.id)
      .eq("task_id", id)
      .order("created_at", { ascending: false })
      .limit(TASK_ACTIVITY_LIMIT),
    supabase
      .from("task_comments")
      .select(COMMENT_COLUMNS)
      .eq("workspace_id", workspace.id)
      .eq("task_id", id)
      .order("created_at", { ascending: true }),
  ]);
  const task = data.tasks.find((t) => t.id === id);
  if (!task) notFound();
  if (error) throw new Error(`Could not load task activity: ${error.message}`);
  if (commentError) throw new Error(`Could not load comments: ${commentError.message}`);

  const memberById = new Map(data.members.map((m) => [m.id, m]));
  const [row] = toRows([task], data);
  return {
    today: data.today,
    now: data.now,
    row,
    creator: task.createdById ? (memberById.get(task.createdById) ?? null) : null,
    activity: rows.map(toActivity).map((event) => ({
      event,
      actor: event.actorId ? (memberById.get(event.actorId) ?? null) : null,
    })),
    comments: commentRows.map(toComment).map((comment) => ({
      comment,
      author: comment.authorId ? (memberById.get(comment.authorId) ?? null) : null,
      canDelete: comment.authorId === user.id || user.role !== "member",
    })),
    projectOptions: projectOptionsFor(data.projects, task.projectId),
    members: data.members,
    canDelete: user.role !== "member" || task.createdById === user.id,
  };
}
