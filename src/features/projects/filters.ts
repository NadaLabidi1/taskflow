import type { ProjectSummary } from "@/features/projects/queries";
import { isOpenProject } from "@/lib/business-rules";
import { PROJECT_STATUSES, type ProjectStatus } from "@/types/domain";

// Search, filters, sorting and view mode for the Projects page (PRD §9.4,
// §9.9). They live in the URL (?q=…&status=…&sort=…), which gives:
//   - SEARCH-01: they combine naturally, one query string
//   - shareable links, back/forward, survives refresh
//   - SEARCH-03: "reset" is just a link to /projects
// URL input is untrusted, so parsing falls back to defaults for anything odd.

export const PROJECT_SORTS = ["due", "name", "created"] as const;
export type ProjectSort = (typeof PROJECT_SORTS)[number];

export const PROJECT_VIEWS = ["grid", "list"] as const;
export type ProjectView = (typeof PROJECT_VIEWS)[number];

export type ProjectFilters = {
  q: string;
  status: ProjectStatus | "all";
  /** A member id, or "all". */
  owner: string;
  sort: ProjectSort;
  view: ProjectView;
};

export const DEFAULT_PROJECT_FILTERS: ProjectFilters = {
  q: "",
  status: "all",
  owner: "all",
  sort: "due",
  view: "grid",
};

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const oneOf = <T extends string>(value: string, allowed: readonly T[], fallback: T): T =>
  (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

export function parseProjectFilters(params: SearchParams): ProjectFilters {
  return {
    q: first(params.q).trim().slice(0, 100),
    status: oneOf(first(params.status), ["all", ...PROJECT_STATUSES], "all"),
    owner: /^[0-9a-f-]{36}$/i.test(first(params.owner)) ? first(params.owner) : "all",
    sort: oneOf(first(params.sort), PROJECT_SORTS, "due"),
    view: oneOf(first(params.view), PROJECT_VIEWS, "grid"),
  };
}

/** The query string for a set of filters, leaving out defaults to keep URLs short. */
export function projectFiltersToSearch(filters: ProjectFilters): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_PROJECT_FILTERS) as (keyof ProjectFilters)[]) {
    if (filters[key] !== DEFAULT_PROJECT_FILTERS[key]) params.set(key, filters[key]);
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** True when anything other than the view differs from the defaults. */
export function hasActiveFilters(filters: ProjectFilters): boolean {
  return (
    filters.q !== "" ||
    filters.status !== DEFAULT_PROJECT_FILTERS.status ||
    filters.owner !== DEFAULT_PROJECT_FILTERS.owner ||
    filters.sort !== DEFAULT_PROJECT_FILTERS.sort
  );
}

const NO_DATE = "9999-12-31";
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

const COMPARE: Record<ProjectSort, (a: ProjectSummary, b: ProjectSummary) => number> = {
  // Default: work in progress first, then nearest deadline (none last).
  due: (a, b) =>
    Number(!isOpenProject(a.project)) - Number(!isOpenProject(b.project)) ||
    (a.project.dueDate ?? NO_DATE).localeCompare(b.project.dueDate ?? NO_DATE),
  name: (a, b) => collator.compare(a.project.name, b.project.name),
  // Newest first.
  created: (a, b) => b.project.createdAt.localeCompare(a.project.createdAt),
};

/** Applies search, filters and sort together (SEARCH-01). Doesn't mutate its input. */
export function applyProjectFilters(summaries: ProjectSummary[], filters: ProjectFilters): ProjectSummary[] {
  const needle = filters.q.toLocaleLowerCase();
  return summaries
    .filter(({ project }) => filters.status === "all" || project.status === filters.status)
    .filter(({ project }) => filters.owner === "all" || project.ownerId === filters.owner)
    .filter(
      ({ project }) =>
        !needle ||
        project.name.toLocaleLowerCase().includes(needle) ||
        (project.clientName?.toLocaleLowerCase().includes(needle) ?? false),
    )
    .toSorted((a, b) => COMPARE[filters.sort](a, b) || collator.compare(a.project.name, b.project.name));
}
