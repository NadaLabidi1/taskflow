import type { Metadata } from "next";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";

import { FilterTabs } from "@/components/filter-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskList } from "@/features/tasks/components/task-list";
import { getMyTasks, type TaskRow } from "@/features/tasks/queries";
import { isCompleted } from "@/lib/business-rules";
import type { CalendarDate } from "@/types/domain";

export const metadata: Metadata = { title: "My Tasks" };

// The PRD §9.8 views. Each is a predicate over a row, so counts and the list
// always agree, and adding a view is one entry.
const VIEWS = {
  all: { label: "All", empty: "Nothing is assigned to you.", test: () => true },
  today: {
    label: "Today",
    empty: "Nothing due today.",
    test: (r: TaskRow, today: CalendarDate) => !isCompleted(r.task) && r.task.dueDate === today,
  },
  upcoming: { label: "Upcoming", empty: "Nothing due in the next 7 days.", test: (r: TaskRow) => r.isUpcoming },
  overdue: { label: "Overdue", empty: "No overdue tasks. Nice.", test: (r: TaskRow) => r.isOverdue },
  completed: { label: "Completed", empty: "No completed tasks yet.", test: (r: TaskRow) => isCompleted(r.task) },
} satisfies Record<string, { label: string; empty: string; test: (r: TaskRow, today: CalendarDate) => boolean }>;

type View = keyof typeof VIEWS;

// URL input is untrusted: anything unexpected falls back to "all".
function parseView(value: string | string[] | undefined): View {
  return typeof value === "string" && Object.hasOwn(VIEWS, value) ? (value as View) : "all";
}

async function MyTasksContent({ searchParams }: { searchParams: PageProps<"/my-tasks">["searchParams"] }) {
  const view = parseView((await searchParams).view);
  const { rows, today } = await getMyTasks();
  const views = Object.keys(VIEWS) as View[];
  const shown = rows.filter((r) => VIEWS[view].test(r, today));

  return (
    <>
      <FilterTabs
        label="Filter my tasks"
        tabs={views.map((v) => ({
          label: VIEWS[v].label,
          href: v === "all" ? "/my-tasks" : `/my-tasks?view=${v}`,
          active: v === view,
          count: rows.filter((r) => VIEWS[v].test(r, today)).length,
        }))}
      />
      {shown.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
          <CircleCheck aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{VIEWS[view].empty}</p>
        </div>
      ) : (
        <TaskList rows={shown} today={today} />
      )}
    </>
  );
}

function MyTasksSkeleton() {
  return (
    <div role="status" aria-label="Loading your tasks" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-96 max-w-full rounded-lg" />
      {Array.from({ length: 2 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  );
}

export default function MyTasksPage({ searchParams }: PageProps<"/my-tasks">) {
  return (
    <>
      <PageHeader
        title="My Tasks"
        description="Everything assigned to you, across every project."
        actions={<SampleDataBadge />}
      />
      <Suspense fallback={<MyTasksSkeleton />}>
        <MyTasksContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
