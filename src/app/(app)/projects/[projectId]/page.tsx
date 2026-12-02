import type { Metadata } from "next";
import { ArrowLeft, ListChecks, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { MemberAvatar } from "@/components/member-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PROJECT_COLOR_CLASSES } from "@/features/projects/colors";
import { ProjectActions } from "@/features/projects/components/project-actions";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";
import { getProjectDetail, type ProjectDetail } from "@/features/projects/queries";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { TaskList } from "@/features/tasks/components/task-list";
import { formatCalendarDate, formatTimeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Project" };

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: "alert" }) {
  return (
    <div className="flex flex-col gap-1 p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("font-heading text-2xl leading-none font-medium tabular-nums", tone === "alert" && "text-destructive")}>
        {value}
      </dd>
    </div>
  );
}

function ProjectActivity({ items, now }: { items: ProjectDetail["activity"]; now: Date }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  return (
    <ol className="space-y-3">
      {items.map(({ event, actor }) => (
        <li key={event.id} className="flex gap-3 text-sm">
          {actor ? (
            <MemberAvatar member={actor} />
          ) : (
            <span aria-hidden className="inline-flex size-7 shrink-0 rounded-full bg-muted" />
          )}
          <div className="min-w-0">
            <p className="leading-snug">
              <span className="font-medium">{actor?.name ?? "A former member"}</span>{" "}
              <span className="text-muted-foreground">
                {event.description.charAt(0).toLowerCase() + event.description.slice(1)}
              </span>
            </p>
            <time dateTime={event.createdAt} className="text-xs text-muted-foreground">
              {formatTimeAgo(event.createdAt, now)}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}

async function ProjectContent({ params }: { params: PageProps<"/projects/[projectId]">["params"] }) {
  const { projectId } = await params;
  const { summary, tasks, activity, members, projectOptions, canManage, today, now } = await getProjectDetail(projectId);
  const { project, owner, totalTasks, doneTasks, openTasks, overdueTasks, progress } = summary;
  const percent = Math.round(progress * 100);

  return (
    <>
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {project.color && (
              <span aria-hidden className={cn("size-2 rounded-full", PROJECT_COLOR_CLASSES[project.color])} />
            )}
            {project.clientName ?? "Internal project"}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-[1.75rem] leading-tight font-medium tracking-[-0.028em] [font-stretch:96%]">
              {project.name}
            </h1>
            <ProjectStatusBadge status={project.status} />
          </div>
          {project.description && <p className="max-w-prose text-sm text-muted-foreground">{project.description}</p>}
          <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm">
            <div className="flex items-center gap-2">
              <dt className="text-muted-foreground">Owner</dt>
              <dd className="flex items-center gap-1.5">
                {owner ? (
                  <>
                    <MemberAvatar member={owner} className="size-6 text-[0.625rem]" />
                    {owner.name}
                  </>
                ) : (
                  "No owner"
                )}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Start</dt>
              <dd>{project.startDate ? formatCalendarDate(project.startDate) : "Not set"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Due</dt>
              <dd>{project.dueDate ? formatCalendarDate(project.dueDate) : "Not set"}</dd>
            </div>
          </dl>
        </div>
        {canManage && <ProjectActions project={project} members={members} taskCount={totalTasks} />}
      </header>

      {/* PRD §9.5 project progress (PDETAIL-03: recomputed from tasks on every load). */}
      <Card className="gap-0 py-0">
        <h2 className="sr-only">Progress</h2>
        <dl className="grid grid-cols-2 divide-x divide-y sm:grid-cols-4 sm:divide-y-0">
          <Stat label="Total tasks" value={totalTasks} />
          <Stat label="Completed" value={doneTasks} />
          <Stat label="Remaining" value={openTasks} />
          <Stat label={overdueTasks > 0 ? `Complete · ${overdueTasks} overdue` : "Complete"} value={`${percent}%`} tone={overdueTasks > 0 ? "alert" : undefined} />
        </dl>
        <div
          role="progressbar"
          aria-label={`${project.name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-1 overflow-hidden rounded-b-xl bg-chart-track"
        >
          <div className="h-full bg-chart-series" style={{ width: `${percent}%` }} />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="project-tasks" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="project-tasks" className="font-heading text-base font-medium">
              Tasks
            </h2>
            {/* Any member can add tasks (approved permission model). */}
            <TaskFormDialog
              projects={projectOptions}
              members={members}
              defaultProjectId={project.id}
              trigger={
                <Button variant="outline" size="sm">
                  <Plus aria-hidden />
                  Add task
                </Button>
              }
            />
          </div>
          {tasks.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
              <ListChecks aria-hidden className="size-5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No tasks in this project yet.</p>
            </div>
          ) : (
            <TaskList rows={tasks} today={today} showProject={false} />
          )}
        </section>

        <section aria-labelledby="project-activity" className="space-y-3">
          <h2 id="project-activity" className="font-heading text-base font-medium">
            Activity
          </h2>
          <Card className="px-4 py-4">
            <ProjectActivity items={activity} now={now} />
          </Card>
        </section>
      </div>
    </>
  );
}

function ProjectSkeleton() {
  return (
    <div role="status" aria-label="Loading project" className="flex flex-col gap-6">
      <Skeleton className="h-24 w-full max-w-xl rounded-lg" />
      <Skeleton className="h-20 rounded-xl" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

export default function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
  return (
    <>
      <Link
        href="/projects"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Projects
      </Link>
      <Suspense fallback={<ProjectSkeleton />}>
        <ProjectContent params={params} />
      </Suspense>
    </>
  );
}
