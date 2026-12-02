import "server-only";

import { notFound } from "next/navigation";
import * as z from "zod";

import { projectOptionsFor } from "@/features/tasks/queries";
import { toRows, type TaskRow } from "@/features/tasks/rows";
import { ACTIVITY_COLUMNS, toActivity } from "@/features/workspace/mappers";
import { getWorkspaceData } from "@/features/workspace/queries";
import { isOverdue, projectProgress } from "@/lib/business-rules";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  PROJECT_STATUSES,
  type ActivityEvent,
  type CalendarDate,
  type Member,
  type Project,
  type ProjectStatus,
  type Task,
} from "@/types/domain";

export type ProjectSummary = {
  project: Project;
  /** Null if the project has no owner (or the owner left the workspace). */
  owner: Member | null;
  /** Everyone with a task on the project, owner first. */
  team: Member[];
  totalTasks: number;
  doneTasks: number;
  openTasks: number;
  overdueTasks: number;
  /** 0–1 */
  progress: number;
};

function summarize(project: Project, tasks: Task[], memberById: Map<string, Member>, today: CalendarDate): ProjectSummary {
  const own = tasks.filter((t) => t.projectId === project.id);
  const { total, done, progress } = projectProgress(project.id, tasks);
  const owner = project.ownerId ? (memberById.get(project.ownerId) ?? null) : null;
  const teamIds = new Set([
    ...(owner ? [owner.id] : []),
    ...own.flatMap((t) => (t.assigneeId ? [t.assigneeId] : [])),
  ]);
  return {
    project,
    owner,
    team: [...teamIds].flatMap((id) => memberById.get(id) ?? []),
    totalTasks: total,
    doneTasks: done,
    openTasks: total - done,
    overdueTasks: own.filter((t) => isOverdue(t, today)).length,
    progress,
  };
}

export type ProjectsOverview = {
  today: CalendarDate;
  summaries: ProjectSummary[];
  countByStatus: Record<ProjectStatus | "all", number>;
  /** For the owner filter and the project form. */
  members: Member[];
  /** UI hint only (show/hide buttons). The server re-checks on every action. */
  canManage: boolean;
};

export async function getProjectsOverview(): Promise<ProjectsOverview> {
  const [{ today, projects, tasks, members }, { user }] = await Promise.all([getWorkspaceData(), requireSession()]);
  const memberById = new Map(members.map((m) => [m.id, m]));

  const countByStatus = Object.fromEntries([
    ["all", projects.length],
    ...PROJECT_STATUSES.map((status) => [status, projects.filter((p) => p.status === status).length]),
  ]) as ProjectsOverview["countByStatus"];

  return {
    today,
    summaries: projects.map((p) => summarize(p, tasks, memberById, today)),
    countByStatus,
    members,
    canManage: user.role !== "member",
  };
}

export type ProjectDetail = {
  today: CalendarDate;
  now: Date;
  summary: ProjectSummary;
  /** All of the project's tasks, done ones included (PDETAIL-02). */
  tasks: TaskRow[];
  /** The project's history, newest first. */
  activity: { event: ActivityEvent; actor: Member | null; task: Task | null }[];
  members: Member[];
  /** For the "Add task" form: projects a task can be filed under. */
  projectOptions: Pick<Project, "id" | "name">[];
  canManage: boolean;
};

const PROJECT_ACTIVITY_LIMIT = 20;

/** One project, or the 404 page. RLS means another workspace's id is also a 404 (PDETAIL-01). */
export async function getProjectDetail(id: string): Promise<ProjectDetail> {
  // Not a UUID: it can't exist, and Postgres would reject the query anyway.
  if (!z.uuid().safeParse(id).success) notFound();

  // The project's own history only needs the workspace id (from the session):
  // fetch it alongside the workspace data rather than after it. (The
  // workspace feed only holds the latest events, hence a separate query.)
  const { user, workspace } = await requireSession();
  const supabase = await createClient();
  const [data, { data: rows, error }] = await Promise.all([
    getWorkspaceData(),
    supabase
      .from("activities")
      .select(ACTIVITY_COLUMNS)
      .eq("workspace_id", workspace.id)
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(PROJECT_ACTIVITY_LIMIT),
  ]);
  const project = data.projects.find((p) => p.id === id);
  if (!project) notFound();
  if (error) throw new Error(`Could not load project activity: ${error.message}`);

  const memberById = new Map(data.members.map((m) => [m.id, m]));
  const taskById = new Map(data.tasks.map((t) => [t.id, t]));
  const ownTasks = data.tasks.filter((t) => t.projectId === id);

  return {
    today: data.today,
    now: data.now,
    summary: summarize(project, data.tasks, memberById, data.today),
    tasks: toRows(ownTasks, data),
    activity: rows.map(toActivity).map((event) => ({
      event,
      actor: event.actorId ? (memberById.get(event.actorId) ?? null) : null,
      task: event.taskId ? (taskById.get(event.taskId) ?? null) : null,
    })),
    members: data.members,
    projectOptions: projectOptionsFor(data.projects, id),
    canManage: user.role !== "member",
  };
}
