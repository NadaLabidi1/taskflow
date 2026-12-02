import type { Metadata } from "next";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { MemberAvatar } from "@/components/member-avatar";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskComments } from "@/features/comments/components/task-comments";
import { TaskActions, TaskStatusSelect } from "@/features/tasks/components/task-controls";
import { AssigneeAvatar, DueLabel, PriorityLabel } from "@/features/tasks/components/task-meta";
import { getTaskDetail, type TaskDetail } from "@/features/tasks/queries";
import { formatCalendarDate, formatTimeAgo } from "@/lib/dates";

export const metadata: Metadata = { title: "Task" };

/** One read-only fact: its own little <dl>, so the editable Status control can sit beside it in the same grid. */
function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <dl className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex min-h-7 items-center gap-2 text-sm">{children}</dd>
    </dl>
  );
}

function TaskActivity({ items, now }: { items: TaskDetail["activity"]; now: Date }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  return (
    <ol className="space-y-3">
      {items.map(({ event, actor }) => (
        <li key={event.id} className="flex gap-3 text-sm">
          {actor ? <MemberAvatar member={actor} /> : <span aria-hidden className="size-7 shrink-0 rounded-full bg-muted" />}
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

async function TaskContent({ params }: { params: PageProps<"/tasks/[taskId]">["params"] }) {
  const { taskId } = await params;
  const { row, creator, activity, comments, projectOptions, members, canDelete, today, now } = await getTaskDetail(taskId);
  const { task, project, assignee, isOverdue } = row;
  const done = task.status === "done";

  return (
    <>
      <Link
        href={`/projects/${project.id}`}
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {project.name}
      </Link>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <h1 className="flex min-w-0 items-start gap-2 font-heading text-[1.75rem] leading-tight font-medium tracking-[-0.028em] [font-stretch:96%]">
          {done && <CheckCircle2 aria-label="Done" className="mt-1.5 size-6 shrink-0 text-primary" />}
          <span className="min-w-0 break-words">{task.title}</span>
        </h1>
        <TaskActions task={task} projects={projectOptions} members={members} canDelete={canDelete} returnTo={`/projects/${project.id}`} />
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Card className="px-5 py-5">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="grid">
                {/* Keyed by status so a change made elsewhere resets the select. */}
                <TaskStatusSelect key={task.status} task={task} />
              </div>
              <Detail label="Priority">
                <PriorityLabel priority={task.priority} />
              </Detail>
              <Detail label="Assignee">
                <AssigneeAvatar member={assignee} className="size-6 text-[0.625rem]" />
                {assignee?.name ?? "Unassigned"}
              </Detail>
              <Detail label="Due">
                {task.dueDate ? (
                  <>
                    {formatCalendarDate(task.dueDate)}
                    <DueLabel due={task.dueDate} today={today} isOverdue={isOverdue} done={done} />
                  </>
                ) : (
                  "No due date"
                )}
              </Detail>
            </div>
          </Card>

          <section aria-labelledby="task-description" className="space-y-2">
            <h2 id="task-description" className="font-heading text-base font-medium">
              Description
            </h2>
            {task.description ? (
              // Plain text, line breaks kept. Never rendered as HTML.
              <p className="max-w-prose text-sm whitespace-pre-wrap">{task.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground">No description.</p>
            )}
          </section>

          <section aria-labelledby="task-comments" className="space-y-3">
            <h2 id="task-comments" className="font-heading text-base font-medium">
              Comments{" "}
              <span className="text-sm font-normal text-muted-foreground tabular-nums">{comments.length}</span>
            </h2>
            <Card className="px-4 py-4">
              <TaskComments taskId={task.id} items={comments} now={now} />
            </Card>
          </section>

          <p className="text-xs text-muted-foreground">
            Created {formatTimeAgo(task.createdAt, now)}
            {creator ? ` by ${creator.name}` : ""}
            {done && task.completedAt ? ` · completed ${formatTimeAgo(task.completedAt, now)}` : ""}
          </p>
        </div>

        <section aria-labelledby="task-activity" className="space-y-3">
          <h2 id="task-activity" className="font-heading text-base font-medium">
            Activity
          </h2>
          <Card className="px-4 py-4">
            <TaskActivity items={activity} now={now} />
          </Card>
        </section>
      </div>
    </>
  );
}

function TaskSkeleton() {
  return (
    <div role="status" aria-label="Loading task" className="flex flex-col gap-6">
      <Skeleton className="h-5 w-40 rounded" />
      <Skeleton className="h-10 w-full max-w-xl rounded-lg" />
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );
}

export default function TaskPage({ params }: PageProps<"/tasks/[taskId]">) {
  return (
    <Suspense fallback={<TaskSkeleton />}>
      <TaskContent params={params} />
    </Suspense>
  );
}
