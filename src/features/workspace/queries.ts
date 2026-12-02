import "server-only";

import { cache } from "react";

import {
  ACTIVITY_COLUMNS,
  MEMBER_COLUMNS,
  PROJECT_COLUMNS,
  TASK_COLUMNS,
  toActivity,
  toMember,
  toProject,
  toTask,
} from "@/features/workspace/mappers";
import { requireSession } from "@/lib/auth/session";
import { toCalendarDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { ActivityEvent, CalendarDate, Member, Project, Task, Workspace } from "@/types/domain";

export type WorkspaceData = {
  workspace: Workspace;
  members: Member[];
  projects: Project[];
  tasks: Task[];
  /** The most recent activity, newest first. */
  activity: ActivityEvent[];
  now: Date;
  /** `now` as a calendar date in the current user's timezone. */
  today: CalendarDate;
  timeZone: string;
};

/** Enough history for the dashboard and a project's recent feed. */
const RECENT_ACTIVITY_LIMIT = 50;

// The one place every page reads workspace data from. React's cache() dedupes
// it per request: several components can call it, the queries run once.
//
// Security: the client acts as the signed-in user, so Row Level Security
// already limits every query to their workspaces (DASH-03, SEARCH-02). The
// explicit workspace_id filters choose WHICH of their workspaces; they are not
// what keeps other tenants out.
//
// Scale: this loads all of a workspace's projects and tasks, then the pure
// functions in lib/business-rules.ts and features/*/metrics.ts compute views.
// Right for a 3–10 person agency (hundreds to low thousands of tasks); if a
// workspace outgrows it, the heavy aggregates move into SQL behind the same
// function signatures.
export const getWorkspaceData = cache(async (): Promise<WorkspaceData> => {
  const { user, workspace } = await requireSession();
  const now = new Date();
  const today = toCalendarDate(now, user.timeZone);

  const supabase = await createClient();
  // Four independent queries, sent in parallel rather than one after another.
  const [members, projects, tasks, activity] = await Promise.all([
    supabase.from("workspace_members").select(MEMBER_COLUMNS).eq("workspace_id", workspace.id),
    supabase.from("projects").select(PROJECT_COLUMNS).eq("workspace_id", workspace.id),
    supabase.from("tasks").select(TASK_COLUMNS).eq("workspace_id", workspace.id),
    supabase
      .from("activities")
      .select(ACTIVITY_COLUMNS)
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(RECENT_ACTIVITY_LIMIT),
  ]);

  // Fail loudly: the page's error boundary shows a retry state (PRD §11.5)
  // instead of silently rendering an empty workspace.
  for (const [label, result] of Object.entries({ members, projects, tasks, activity })) {
    if (result.error) throw new Error(`Could not load ${label}: ${result.error.message}`);
  }

  return {
    workspace,
    members: (members.data ?? []).map(toMember),
    projects: (projects.data ?? []).map(toProject),
    tasks: (tasks.data ?? []).map(toTask),
    activity: (activity.data ?? []).map(toActivity),
    now,
    today,
    timeZone: user.timeZone,
  };
});
