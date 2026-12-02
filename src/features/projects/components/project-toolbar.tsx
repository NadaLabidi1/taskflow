"use client";

import { LayoutGrid, List, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";

import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_PROJECT_FILTERS,
  hasActiveFilters,
  projectFiltersToSearch,
  type ProjectFilters,
  type ProjectView,
} from "@/features/projects/filters";
import { cn } from "@/lib/utils";
import type { Member } from "@/types/domain";

const SORT_LABELS = { due: "Nearest deadline", name: "Name (A–Z)", created: "Newest first" } as const;

/**
 * Search, owner filter, sort and view switch for the Projects page. It's a
 * GET form (next/form): submitting puts the values in the URL and the server
 * renders the result. Works without JavaScript (press Enter / "Apply");
 * with it, selects apply as soon as they change.
 */
export function ProjectToolbar({ filters, members }: { filters: ProjectFilters; members: Member[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();
  const viewHref = (view: ProjectView) => `/projects${projectFiltersToSearch({ ...filters, view })}`;

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <Form ref={formRef} action="/projects" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center" role="search">
        {/* Keep the status tab and view when searching. */}
        {filters.status !== "all" && <input type="hidden" name="status" value={filters.status} />}
        {filters.view !== "grid" && <input type="hidden" name="view" value={filters.view} />}

        <div className="relative sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor="project-search" className="sr-only">
            Search projects
          </label>
          <Input
            id="project-search"
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search projects or clients"
            className="h-9 pl-8 pointer-coarse:h-11"
          />
        </div>

        <label htmlFor="project-owner" className="sr-only">
          Owner
        </label>
        <NativeSelect id="project-owner" name="owner" defaultValue={filters.owner} onChange={submit} className="sm:w-44">
          <option value="all">Any owner</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </NativeSelect>

        <label htmlFor="project-sort" className="sr-only">
          Sort by
        </label>
        <NativeSelect id="project-sort" name="sort" defaultValue={filters.sort} onChange={submit} className="sm:w-44">
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>

        {/* For keyboard and no-JS users; search also applies on Enter. */}
        <Button type="submit" variant="outline" className="h-9 pointer-coarse:h-11">
          Apply
        </Button>

        {hasActiveFilters(filters) && (
          // SEARCH-03: one obvious way back to everything.
          <Link
            href={`/projects${projectFiltersToSearch({ ...DEFAULT_PROJECT_FILTERS, view: filters.view })}`}
            className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
            Reset filters
          </Link>
        )}
      </Form>

      <nav aria-label="Project layout" className="inline-flex w-fit rounded-lg bg-muted p-0.5">
        {(
          [
            ["grid", "Grid", LayoutGrid],
            ["list", "List", List],
          ] as const
        ).map(([view, label, Icon]) => (
          <Link
            key={view}
            href={viewHref(view)}
            scroll={false}
            aria-current={filters.view === view ? "page" : undefined}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-sm pointer-coarse:h-11",
              filters.view === view
                ? "bg-background font-medium text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
