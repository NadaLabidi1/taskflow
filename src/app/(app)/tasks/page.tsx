import type { Metadata } from "next";
import { Suspense } from "react";
import { ListChecks, Plus } from "lucide-react";

import { FilterTabs } from "@/components/filter-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskBoard } from "@/features/tasks/components/task-board";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskToolbar } from "@/features/tasks/components/task-toolbar";
import { applyTaskFilters, parseTaskFilters, taskFiltersToSearch } from "@/features/tasks/filters";
import { DONE_VISIBLE_DAYS, getTasksPageData } from "@/features/tasks/queries";
import { TASK_STATUS_LABELS } from "@/lib/labels";
import { TASK_STATUSES } from "@/types/domain";

export const metadata: Metadata = { title: "Tasks" };

async function TasksContent({ searchParams }: { searchParams: PageProps<"/tasks">["searchParams"] }) {
  const filters = parseTaskFilters(await searchParams);
  const { rows, today, staleDoneIds, members, projectOptions, currentUserId } = await getTasksPageData();

  // The default view is about current work: tasks done more than a week ago
  // only appear when you ask for "Done".
  const pool = filters.status === "done" ? rows : rows.filter((r) => !staleDoneIds.has(r.task.id));
  const shown = applyTaskFilters(pool, filters, { today, currentUserId });
  const countFor = (status: (typeof TASK_STATUSES)[number] | "all") =>
    applyTaskFilters(status === "done" ? rows : pool, { ...filters, status }, { today, currentUserId }).length;

  const newTask = (
    <TaskFormDialog
      projects={projectOptions}
      members={members}
      defaultProjectId={filters.project !== "all" ? filters.project : undefined}
      trigger={
        <Button>
          <Plus aria-hidden />
          New task
        </Button>
      }
    />
  );

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs
          label="Filter tasks by status"
          tabs={(["all", ...TASK_STATUSES] as const).map((status) => ({
            label: status === "all" ? "All" : TASK_STATUS_LABELS[status],
            href: `/tasks${taskFiltersToSearch({ ...filters, status })}`,
            active: filters.status === status,
            // Counts reflect the other filters, so the tabs answer "how many of these?"
            count: countFor(status),
          }))}
        />
        {newTask}
      </div>

      <TaskToolbar key={taskFiltersToSearch(filters)} filters={filters} members={members} projects={projectOptions} />

      {filters.status === "all" && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Showing open tasks and those completed in the last {DONE_VISIBLE_DAYS} days. Older ones are under “Done”.
        </p>
      )}

      {shown.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 text-center">
          <ListChecks aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {rows.length === 0
              ? projectOptions.length === 0
                ? "No tasks yet. Tasks belong to projects, so start by creating a project."
                : "No tasks yet. Add the first one."
              : "No tasks match these filters."}
          </p>
          {rows.length === 0 && projectOptions.length > 0 && newTask}
        </div>
      ) : filters.view === "board" ? (
        <TaskBoard
          rows={shown}
          today={today}
          projects={projectOptions}
          members={members}
          defaultProjectId={filters.project !== "all" ? filters.project : undefined}
        />
      ) : (
        <TaskList rows={shown} today={today} />
      )}
      <p className="sr-only" role="status">
        {shown.length} {shown.length === 1 ? "task" : "tasks"} shown
      </p>
    </>
  );
}

function TasksSkeleton() {
  return (
    <div role="status" aria-label="Loading tasks" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-96 max-w-full rounded-lg" />
      <Skeleton className="h-9 w-full max-w-3xl rounded-lg" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  );
}

export default function TasksPage({ searchParams }: PageProps<"/tasks">) {
  return (
    <>
      <PageHeader title="Tasks" description="Work across all projects, by status, priority and owner." />
      <Suspense fallback={<TasksSkeleton />}>
        <TasksContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
