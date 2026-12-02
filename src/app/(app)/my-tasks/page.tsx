import type { Metadata } from "next";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";

import { FilterTabs } from "@/components/filter-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskToolbar } from "@/features/tasks/components/task-toolbar";
import { applyTaskFilters, parseTaskFilters, taskFiltersToSearch } from "@/features/tasks/filters";
import { MY_TASK_VIEWS, MY_TASK_VIEW_KEYS, inMyTaskView, parseMyTaskView } from "@/features/tasks/my-tasks";
import { getMyTasksPageData } from "@/features/tasks/queries";

export const metadata: Metadata = { title: "My Tasks" };

async function MyTasksContent({ searchParams }: { searchParams: PageProps<"/my-tasks">["searchParams"] }) {
  const params = await searchParams;
  const show = parseMyTaskView(params.show);
  // The toolbar's search, project, priority and sort. Status comes from the
  // view tabs and the assignee is always "me", so neither is a filter here.
  const filters = { ...parseTaskFilters(params), status: "all" as const, assignee: "all", due: "any" as const, view: "list" as const };
  const { rows, today, projectOptions, members, currentUserId } = await getMyTasksPageData();

  const filtered = applyTaskFilters(rows, filters, { today, currentUserId });
  const shown = filtered.filter((r) => inMyTaskView(r, show, today));
  const search = taskFiltersToSearch(filters);
  const hrefFor = (view: (typeof MY_TASK_VIEW_KEYS)[number]) => {
    const query = new URLSearchParams(search);
    if (view !== "all") query.set("show", view);
    const qs = query.toString();
    return `/my-tasks${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <FilterTabs
        label="Filter my tasks"
        tabs={MY_TASK_VIEW_KEYS.map((view) => ({
          label: MY_TASK_VIEWS[view].label,
          href: hrefFor(view),
          active: view === show,
          count: filtered.filter((r) => inMyTaskView(r, view, today)).length,
        }))}
      />

      <TaskToolbar
        key={search + show}
        filters={filters}
        members={members}
        projects={projectOptions}
        basePath="/my-tasks"
        keep={show === "all" ? {} : { show }}
        showAssignee={false}
        showDue={false}
        showViewSwitch={false}
      />

      {shown.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
          <CircleCheck aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {filtered.length === rows.length ? MY_TASK_VIEWS[show].empty : "No tasks match these filters."}
          </p>
        </div>
      ) : (
        <TaskList rows={shown} today={today} statusControl />
      )}
      <p className="sr-only" role="status">
        {shown.length} {shown.length === 1 ? "task" : "tasks"} shown
      </p>
    </>
  );
}

function MyTasksSkeleton() {
  return (
    <div role="status" aria-label="Loading your tasks" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-96 max-w-full rounded-lg" />
      <Skeleton className="h-9 w-full max-w-2xl rounded-lg" />
      {Array.from({ length: 2 }, (_, i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  );
}

export default function MyTasksPage({ searchParams }: PageProps<"/my-tasks">) {
  return (
    <>
      <PageHeader title="My Tasks" description="Everything assigned to you, across every project." />
      <Suspense fallback={<MyTasksSkeleton />}>
        <MyTasksContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
