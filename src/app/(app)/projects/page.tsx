import type { Metadata } from "next";
import { Suspense } from "react";
import { FolderKanban, Plus } from "lucide-react";

import { FilterTabs } from "@/components/filter-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectCard } from "@/features/projects/components/project-card";
import { ProjectFormDialog } from "@/features/projects/components/project-form-dialog";
import { ProjectList } from "@/features/projects/components/project-list";
import { ProjectToolbar } from "@/features/projects/components/project-toolbar";
import { applyProjectFilters, parseProjectFilters, projectFiltersToSearch } from "@/features/projects/filters";
import { getProjectsOverview } from "@/features/projects/queries";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { PROJECT_STATUSES, type Member } from "@/types/domain";

export const metadata: Metadata = { title: "Projects" };

function NewProjectButton({ members }: { members: Member[] }) {
  return (
    <ProjectFormDialog
      members={members}
      trigger={
        <Button>
          <Plus aria-hidden />
          New project
        </Button>
      }
    />
  );
}

async function ProjectsContent({ searchParams }: { searchParams: PageProps<"/projects">["searchParams"] }) {
  const filters = parseProjectFilters(await searchParams);
  const { summaries, countByStatus, today, members, canManage } = await getProjectsOverview();
  const shown = applyProjectFilters(summaries, filters);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs
          label="Filter projects by status"
          tabs={(["all", ...PROJECT_STATUSES] as const).map((status) => ({
            label: status === "all" ? "All" : PROJECT_STATUS_LABELS[status],
            // Switching tabs keeps the search, owner, sort and view.
            href: `/projects${projectFiltersToSearch({ ...filters, status })}`,
            active: filters.status === status,
            count: countByStatus[status],
          }))}
        />
        {canManage && <NewProjectButton members={members} />}
      </div>

      {/* Remount when the URL changes so the inputs show the current filters. */}
      <ProjectToolbar key={projectFiltersToSearch(filters)} filters={filters} members={members} />

      {shown.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 text-center">
          <FolderKanban aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {countByStatus.all === 0
              ? canManage
                ? "No projects yet. Create the first one to start planning work."
                : "No projects yet. An owner or admin can create the first one."
              : "No projects match these filters."}
          </p>
          {countByStatus.all === 0 && canManage && <NewProjectButton members={members} />}
        </div>
      ) : filters.view === "list" ? (
        <ProjectList summaries={shown} today={today} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((summary) => (
            <li key={summary.project.id} className="flex">
              <ProjectCard summary={summary} today={today} />
            </li>
          ))}
        </ul>
      )}
      <p className="sr-only" role="status">
        {shown.length} {shown.length === 1 ? "project" : "projects"} shown
      </p>
    </>
  );
}

function ProjectsSkeleton() {
  return (
    <div role="status" aria-label="Loading projects" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-96 max-w-full rounded-lg" />
      <Skeleton className="h-9 w-full max-w-2xl rounded-lg" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-52 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <>
      <PageHeader title="Projects" description="Every client project your agency is running." />
      <Suspense fallback={<ProjectsSkeleton />}>
        <ProjectsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
