import type { Metadata } from "next";
import { Suspense } from "react";

import { MemberAvatar } from "@/components/member-avatar";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { InviteMemberDialog, MemberControls, PendingInvitations } from "@/features/team/components/team-controls";
import { getTeamOverview } from "@/features/team/queries";
import { requireSession } from "@/lib/auth/session";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Team" };

async function TeamContent() {
  const [{ rows, canManage, currentUserId, invitations }, { workspace }] = await Promise.all([
    getTeamOverview(),
    requireSession(),
  ]);
  // Owners/admins get a column of controls; nobody manages the owner or themselves.
  const columns = canManage
    ? "md:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_4.5rem_4.5rem_4.5rem_11rem]"
    : "md:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_5rem_5rem_6rem]";

  return (
    <>
    {canManage && (
      <div className="flex justify-end">
        {workspace.isDemo ? (
          // An invitation from a demo would reach a real inbox: the database
          // refuses it, so the page says so up front.
          <p className="text-sm text-muted-foreground">Invitations are turned off in the demo.</p>
        ) : (
          <InviteMemberDialog />
        )}
      </div>
    )}
    <Card className="gap-0 py-0">
      {/* Column headings for wide screens; phones read each row's own labels. */}
      <div className={cn("hidden gap-4 border-b px-5 py-2.5 text-xs text-muted-foreground md:grid", columns)}>
        <span>Member</span>
        <span>Workload</span>
        <span className="text-right">Overdue</span>
        <span className="text-right">Done, 7d</span>
        <span className="text-right">Projects</span>
        {canManage && <span className="text-right">Role</span>}
      </div>
      <ul className="divide-y">
        {rows.map(({ member, openTasks, overdueTasks, completedLast7Days, projects, relativeLoad }) => (
          <li
            key={member.id}
            className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4", columns)}
          >
            <div className="flex min-w-0 items-center gap-3">
              <MemberAvatar member={member} className="size-9" />
              <div className="min-w-0">
                <p className="flex items-center gap-2 truncate text-sm font-medium">
                  <span className="truncate">{member.name}</span>
                  {member.role !== "member" && (
                    <Badge variant="outline" className="font-normal text-muted-foreground">
                      {WORKSPACE_ROLE_LABELS[member.role]}
                    </Badge>
                  )}
                </p>
                {/* TEAM-04: the same facts for everyone: name, role, title, email. */}
                <p className="truncate text-xs text-muted-foreground">
                  {member.jobTitle ? `${member.jobTitle} · ` : ""}
                  {member.email}
                  {member.id === currentUserId && " · you"}
                </p>
              </div>
            </div>

            <div className="col-span-2 flex items-center gap-3 md:col-span-1">
              <div
                role="meter"
                aria-label={`${member.name} workload`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(relativeLoad * 100)}
                aria-valuetext={`${openTasks} open tasks`}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-chart-track"
              >
                <div className="h-full rounded-full bg-chart-series" style={{ width: `${relativeLoad * 100}%` }} />
              </div>
              <span className="w-14 text-right text-xs text-muted-foreground tabular-nums">
                {openTasks} open
              </span>
            </div>

            <span className={`hidden text-right text-sm tabular-nums md:block ${overdueTasks > 0 ? "font-medium text-destructive" : "text-muted-foreground"}`}>
              {overdueTasks}
            </span>
            <span className="hidden text-right text-sm tabular-nums md:block">{completedLast7Days}</span>
            <span
              className="hidden text-right text-sm tabular-nums md:block"
              title={projects.map((p) => p.name).join(", ")}
            >
              {projects.length}
            </span>
            {canManage && (
              <div className="col-span-2 flex justify-end md:col-span-1">
                {member.role !== "owner" && member.id !== currentUserId ? (
                  <MemberControls member={member} />
                ) : (
                  <span className="text-xs text-muted-foreground">{WORKSPACE_ROLE_LABELS[member.role]}</span>
                )}
              </div>
            )}

            {/* Phone summary line. */}
            <p className="col-span-2 text-xs text-muted-foreground md:hidden">
              <span className={overdueTasks > 0 ? "font-medium text-destructive" : undefined}>
                {overdueTasks} overdue
              </span>{" "}
              · {completedLast7Days} done in 7 days · {projects.length}{" "}
              {projects.length === 1 ? "project" : "projects"}
            </p>
          </li>
        ))}
      </ul>
    </Card>
    {canManage && invitations.length > 0 && (
      <section aria-labelledby="pending-invitations" className="space-y-2">
        <h2 id="pending-invitations" className="font-heading text-base font-medium">
          Pending invitations
        </h2>
        <PendingInvitations invitations={invitations} />
      </section>
    )}
    </>
  );
}

export default function TeamPage() {
  return (
    <>
      <PageHeader
        title="Team"
        description="Who is working on what, and who has room for more."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <TeamContent />
      </Suspense>
    </>
  );
}
