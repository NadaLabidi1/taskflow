import type { Metadata } from "next";
import { Suspense } from "react";
import { ListChecks } from "lucide-react";

import { FilterTabs } from "@/components/filter-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskBoard } from "@/features/tasks/components/task-board";
import { TaskList } from "@/features/tasks/components/task-list";
import { getTasksOverview } from "@/features/tasks/queries";

export const metadata: Metadata = { title: "Tasks" };

type View = "list" | "board";
const parseView = (value: string | string[] | undefined): View => (value === "board" ? "board" : "list");

async function TasksContent({ searchParams }: { searchParams: PageProps<"/tasks">["searchParams"] }) {
  const view = parseView((await searchParams).view);
  const { rows, today } = await getTasksOverview();
  const open = rows.filter((r) => r.task.status !== "done").length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="Task view"
          tabs={[
            { label: "List", href: "/tasks", active: view === "list" },
            { label: "Board", href: "/tasks?view=board", active: view === "board" },
          ]}
        />
        <p className="text-sm text-muted-foreground">
          {open} open · done in the last 7 days shown
        </p>
      </div>
      {rows.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
          <ListChecks aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No tasks yet. Tasks you add to projects show up here.</p>
        </div>
      ) : view === "board" ? (
        <TaskBoard rows={rows} today={today} />
      ) : (
        <TaskList rows={rows} today={today} />
      )}
    </>
  );
}

function TasksSkeleton() {
  return (
    <div role="status" aria-label="Loading tasks" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-40 rounded-lg" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  );
}

export default function TasksPage({ searchParams }: PageProps<"/tasks">) {
  return (
    <>
      <PageHeader
        title="Tasks"
        description="Work across all projects, by status, priority and owner."
      />
      <Suspense fallback={<TasksSkeleton />}>
        <TasksContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
