"use client";

import { Columns3, List, Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";

import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectOption } from "@/features/tasks/components/task-form-dialog";
import {
  DEFAULT_TASK_FILTERS,
  hasActiveTaskFilters,
  taskFiltersToSearch,
  type TaskFilters,
  type TaskView,
} from "@/features/tasks/filters";
import { TASK_PRIORITY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { TASK_PRIORITIES, type Member } from "@/types/domain";

const DUE_LABELS = { any: "Any due date", overdue: "Overdue", today: "Due today", week: "Due in 7 days", none: "No due date" } as const;
const SORT_LABELS = { due: "Nearest deadline", priority: "Most urgent", created: "Newest first", title: "Title (A–Z)" } as const;

/** A labelled select that applies as soon as it changes (no-JS: "Apply"). */
function FilterSelect({
  id,
  label,
  name,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <NativeSelect id={id} name={name} defaultValue={value} onChange={onChange} className="sm:w-40">
        {children}
      </NativeSelect>
    </>
  );
}

/**
 * Search and filters for the Tasks page (PRD §9.9): status lives in the tabs
 * above; everything else is here. A GET form, so the URL is the state.
 */
export function TaskToolbar({
  filters,
  members,
  projects,
  basePath = "/tasks",
  keep = {},
  showAssignee = true,
  showDue = true,
  showViewSwitch = true,
}: {
  filters: TaskFilters;
  members: Member[];
  projects: ProjectOption[];
  /** The page the form submits to. */
  basePath?: "/tasks" | "/my-tasks";
  /** Other URL parameters the page owns (e.g. My Tasks' ?show=), kept across submits. */
  keep?: Record<string, string>;
  showAssignee?: boolean;
  showDue?: boolean;
  showViewSwitch?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();
  // Appends the page's own parameters to a filter query string.
  const withKeep = (search: string) => {
    const params = new URLSearchParams(search);
    for (const [key, value] of Object.entries(keep)) params.set(key, value);
    const query = params.toString();
    return `${basePath}${query ? `?${query}` : ""}`;
  };
  const viewHref = (view: TaskView) => withKeep(taskFiltersToSearch({ ...filters, view }));

  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
      <Form ref={formRef} action={basePath} role="search" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {filters.status !== "all" && <input type="hidden" name="status" value={filters.status} />}
        {filters.view !== "list" && <input type="hidden" name="view" value={filters.view} />}
        {Object.entries(keep).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

        <div className="relative sm:w-56">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor="task-search" className="sr-only">
            Search tasks
          </label>
          <Input
            id="task-search"
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search task titles"
            className="h-9 pl-8 pointer-coarse:h-11"
          />
        </div>

        <FilterSelect id="task-filter-project" label="Project" name="project" value={filters.project} onChange={submit}>
          <option value="all">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </FilterSelect>

        {showAssignee && (
        <FilterSelect id="task-filter-assignee" label="Assignee" name="assignee" value={filters.assignee} onChange={submit}>
          <option value="all">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="none">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </FilterSelect>
        )}

        <FilterSelect id="task-filter-priority" label="Priority" name="priority" value={filters.priority} onChange={submit}>
          <option value="all">Any priority</option>
          {TASK_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {TASK_PRIORITY_LABELS[priority]}
            </option>
          ))}
        </FilterSelect>

        {showDue && (
          <FilterSelect id="task-filter-due" label="Due date" name="due" value={filters.due} onChange={submit}>
            {Object.entries(DUE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
        )}

        <FilterSelect id="task-filter-sort" label="Sort by" name="sort" value={filters.sort} onChange={submit}>
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>

        <Button type="submit" variant="outline" className="h-9 pointer-coarse:h-11">
          Apply
        </Button>

        {hasActiveTaskFilters(filters) && (
          <Link
            href={withKeep(taskFiltersToSearch({ ...DEFAULT_TASK_FILTERS, view: filters.view }))}
            className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
            Reset filters
          </Link>
        )}
      </Form>

      {showViewSwitch && (
      <nav aria-label="Task layout" className="inline-flex w-fit shrink-0 rounded-lg bg-muted p-0.5">
        {(
          [
            ["list", "List", List],
            ["board", "Board", Columns3],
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
      )}
    </div>
  );
}
