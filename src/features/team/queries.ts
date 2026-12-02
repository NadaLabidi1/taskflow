import "server-only";

import { requireSession } from "@/lib/auth/session";
import { isCompleted, isOverdue, tasksInUnarchivedProjects } from "@/lib/business-rules";
import { daysBetween, toCalendarDate } from "@/lib/dates";
import { getWorkspaceData } from "@/features/workspace/queries";
import { createClient } from "@/lib/supabase/server";
import type { Member, Project, WorkspaceRole } from "@/types/domain";

export type MemberWorkload = {
  member: Member;
  openTasks: number;
  overdueTasks: number;
  completedLast7Days: number;
  projects: Project[];
  /** Open tasks relative to the busiest member, 0–1. */
  relativeLoad: number;
};

export type PendingInvitation = {
  id: string;
  email: string;
  role: WorkspaceRole;
  /** Relative path of the invite link, e.g. /invite/<token>. */
  path: string;
  expiresAt: string;
  isExpired: boolean;
};

export type TeamOverview = {
  rows: MemberWorkload[];
  /** UI hint only: show management controls. Every action re-checks. */
  canManage: boolean;
  currentUserId: string;
  /** Open invitations (managers only; RLS returns none to members anyway). */
  invitations: PendingInvitation[];
};

export async function getTeamOverview(): Promise<TeamOverview> {
  const [workload, { user, workspace }] = await Promise.all([getWorkload(), requireSession()]);
  const canManage = user.role !== "member";

  let invitations: PendingInvitation[] = [];
  if (canManage) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("workspace_invitations")
      .select("id, email, role, token, expires_at")
      .eq("workspace_id", workspace.id)
      .is("accepted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Could not load invitations: ${error.message}`);
    const now = Date.now();
    invitations = data.map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role,
      path: `/invite/${i.token}`,
      expiresAt: i.expires_at,
      isExpired: new Date(i.expires_at).getTime() < now,
    }));
  }

  return { rows: workload, canManage, currentUserId: user.id, invitations };
}

async function getWorkload(): Promise<MemberWorkload[]> {
  const { today, timeZone, members, projects, ...data } = await getWorkspaceData();
  const tasks = tasksInUnarchivedProjects(data.tasks, projects);
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const rows = members.map((member) => {
    const own = tasks.filter((t) => t.assigneeId === member.id);
    const open = own.filter((t) => !isCompleted(t));
    const projectIds = new Set(open.map((t) => t.projectId));
    return {
      member,
      openTasks: open.length,
      overdueTasks: open.filter((t) => isOverdue(t, today)).length,
      completedLast7Days: own.filter(
        (t) =>
          t.completedAt !== null &&
          daysBetween(toCalendarDate(new Date(t.completedAt), timeZone), today) < 7,
      ).length,
      projects: [...projectIds].flatMap((id) => projectById.get(id) ?? []),
    };
  });

  const busiest = Math.max(1, ...rows.map((r) => r.openTasks));
  return rows
    .map((r) => ({ ...r, relativeLoad: r.openTasks / busiest }))
    .sort((a, b) => b.openTasks - a.openTasks);
}
