import { FolderKanban } from "lucide-react";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCards } from "@/features/dashboard/components/kpi-cards";
import { ProjectProgressList } from "@/features/dashboard/components/project-progress-list";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import { StatusBreakdown } from "@/features/dashboard/components/status-breakdown";
import { UpcomingDeadlines } from "@/features/dashboard/components/upcoming-deadlines";
import { WeeklyCompletionsChart } from "@/features/dashboard/components/weekly-completions-chart";
import { getDashboardData } from "@/features/dashboard/queries";

function Panel({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          {title}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  );
}

/** A new workspace: explain what will appear here instead of a wall of zeros. */
function EmptyWorkspace() {
  return (
    <Empty className="min-h-96 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderKanban aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Your workspace is ready</EmptyTitle>
        <EmptyDescription>
          Once your team has projects, this page shows what needs attention: overdue tasks,
          upcoming deadlines, project progress and recent activity.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

// Async Server Component: fetches once, renders every section. The page wraps
// it in <Suspense> so the header shows instantly while this streams in.
export async function DashboardContent() {
  const data = await getDashboardData();
  if (data.isEmpty) return <EmptyWorkspace />;
  const now = new Date(data.generatedAt);
  const lastFullWeek = data.weeklyCompletions.at(-2)?.completed ?? 0;

  return (
    <>
      <KpiCards kpis={data.kpis} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Completed tasks"
          description={`Per week, last 8 weeks · ${lastFullWeek} last week`}
          className="lg:col-span-2"
        >
          <WeeklyCompletionsChart data={data.weeklyCompletions} />
        </Panel>
        <Panel title="Open tasks by status" description="Where current work sits">
          <StatusBreakdown data={data.openByStatus} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Project progress"
          description="Share of tasks done, by nearest deadline"
          className="lg:col-span-2"
        >
          <ProjectProgressList items={data.projectProgress} />
        </Panel>
        <Panel title="Upcoming deadlines" description="Overdue and due in the next 7 days">
          <UpcomingDeadlines items={data.deadlines} today={data.today} />
        </Panel>
      </div>

      <Panel title="Recent activity" description="Latest updates from your team">
        <RecentActivity items={data.activity} now={now} />
      </Panel>
    </>
  );
}
