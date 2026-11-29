import type { Metadata } from "next";
import { Suspense } from "react";

import { MemberAvatar } from "@/components/member-avatar";
import { PageHeader } from "@/components/layout/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTeamOverview } from "@/features/team/queries";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "Team" };

async function TeamContent() {
  const team = await getTeamOverview();

  return (
    <Card className="gap-0 py-0">
      {/* Column headings for wide screens; phones read each row's own labels. */}
      <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,14rem)_5rem_5rem_6rem] gap-4 border-b px-5 py-2.5 text-xs text-muted-foreground md:grid">
        <span>Member</span>
        <span>Workload</span>
        <span className="text-right">Overdue</span>
        <span className="text-right">Done, 7d</span>
        <span className="text-right">Projects</span>
      </div>
      <ul className="divide-y">
        {team.map(({ member, openTasks, overdueTasks, completedLast7Days, projects, relativeLoad }) => (
          <li
            key={member.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_5rem_5rem_6rem]"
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
                <p className="truncate text-xs text-muted-foreground">
                  {member.jobTitle ?? WORKSPACE_ROLE_LABELS[member.role]}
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

            {/* Phone summary line. */}
            <p className="col-span-2 text-xs text-muted-foreground md:hidden">
              <span className={overdueTasks > 0 ? "font-medium text-destructive" : undefined}>
                {overdueTasks} overdue
              </span>{" "}
              · {completedLast7Days} done in 7 days · {projects.length} projects
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function TeamPage() {
  return (
    <>
      <PageHeader
        title="Team"
        description="Who is working on what, and who has room for more."
        actions={<SampleDataBadge />}
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <TeamContent />
      </Suspense>
    </>
  );
}
