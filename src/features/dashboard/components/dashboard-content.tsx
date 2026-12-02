import { FolderKanban, FolderPlus, Plus } from "lucide-react";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCards } from "@/features/dashboard/components/kpi-cards";
import { ProjectProgressList } from "@/features/dashboard/components/project-progress-list";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import { StatusBreakdown } from "@/features/dashboard/components/status-breakdown";
import { UpcomingDeadlines } from "@/features/dashboard/components/upcoming-deadlines";
import { WeeklyCompletionsChart } from "@/features/dashboard/components/weekly-completions-chart";
import { getDashboardData, type DashboardPageData } from "@/features/dashboard/queries";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";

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

/** PRD §9.3 A: who, when, and the two things you most often start from here. */
function Welcome({ data }: { data: DashboardPageData }) {
  const { welcome, canManage, members, projectOptions } = data;
  return (
    <section aria-labelledby="welcome" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id="welcome" className="font-heading text-lg font-medium">
          {welcome.greeting}, {welcome.firstName}
        </h2>
        <p className="text-sm text-muted-foreground">{welcome.dateLabel}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canManage && (
          <ProjectFormDialog
            members={members}
            trigger={
              <Button variant={projectOptions.length === 0 ? "default" : "outline"}>
                <FolderPlus aria-hidden />
                New project
              </Button>
            }
          />
        )}
        {projectOptions.length > 0 && (
          <TaskFormDialog
            projects={projectOptions}
            members={members}
            trigger={
              <Button>
                <Plus aria-hidden />
                New task
              </Button>
            }
          />
        )}
      </div>
    </section>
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
  if (data.isEmpty) {
    return (
      <>
        <Welcome data={data} />
        <EmptyWorkspace />
      </>
    );
  }
  const now = new Date(data.generatedAt);
  const lastFullWeek = data.weeklyCompletions.at(-2)?.completed ?? 0;

  return (
    <>
      <Welcome data={data} />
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
