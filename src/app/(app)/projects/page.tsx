import type { Metadata } from "next";
import { Suspense } from "react";
import { FolderKanban } from "lucide-react";

import { FilterTabs } from "@/components/filter-tabs";
import { PageHeader } from "@/components/layout/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectCard } from "@/features/projects/components/project-card";
import { getProjectsOverview } from "@/features/projects/queries";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { PROJECT_STATUSES, type ProjectStatus } from "@/types/domain";

export const metadata: Metadata = { title: "Projects" };

type StatusFilter = ProjectStatus | "all";

// URL input is untrusted: anything unexpected falls back to "all".
function parseStatus(value: string | string[] | undefined): StatusFilter {
  return PROJECT_STATUSES.includes(value as ProjectStatus) ? (value as ProjectStatus) : "all";
}

async function ProjectsContent({ searchParams }: { searchParams: PageProps<"/projects">["searchParams"] }) {
  const status = parseStatus((await searchParams).status);
  const { summaries, countByStatus, today } = await getProjectsOverview();
  const shown = status === "all" ? summaries : summaries.filter((s) => s.project.status === status);

  const filters: StatusFilter[] = ["all", ...PROJECT_STATUSES];
  return (
    <>
      <FilterTabs
        label="Filter projects by status"
        tabs={filters.map((f) => ({
          label: f === "all" ? "All" : PROJECT_STATUS_LABELS[f],
          href: f === "all" ? "/projects" : `/projects?status=${f}`,
          active: f === status,
          count: countByStatus[f],
        }))}
      />
      {shown.length === 0 ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
          <FolderKanban aria-hidden className="size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No projects with this status.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((summary) => (
            <li key={summary.project.id} className="flex">
              <ProjectCard summary={summary} today={today} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ProjectsSkeleton() {
  return (
    <div role="status" aria-label="Loading projects" className="flex flex-col gap-6">
      <Skeleton className="h-8 w-80 rounded-lg" />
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
      <PageHeader
        title="Projects"
        description="Every client project your agency is running."
        actions={<SampleDataBadge />}
      />
      <Suspense fallback={<ProjectsSkeleton />}>
        <ProjectsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
