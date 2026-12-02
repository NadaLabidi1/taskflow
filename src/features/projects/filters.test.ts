import { describe, expect, it } from "vitest";

import {
  DEFAULT_PROJECT_FILTERS,
  applyProjectFilters,
  hasActiveFilters,
  parseProjectFilters,
  projectFiltersToSearch,
} from "@/features/projects/filters";
import type { ProjectSummary } from "@/features/projects/queries";
import { makeProject } from "@/test/factories";
import type { Project } from "@/types/domain";

const OWNER = "a0000000-0000-4000-8000-000000000001";

function summary(overrides: Partial<Project>): ProjectSummary {
  return {
    project: makeProject(overrides),
    owner: null,
    team: [],
    totalTasks: 0,
    doneTasks: 0,
    openTasks: 0,
    overdueTasks: 0,
    progress: 0,
  };
}

const projects = [
  summary({ id: "web", name: "Website Redesign", clientName: "Northwind", dueDate: "2026-04-01", createdAt: "2026-01-03T00:00:00Z", ownerId: OWNER }),
  summary({ id: "brand", name: "Brand identity", clientName: "Harbor & Pine", dueDate: "2026-03-10", createdAt: "2026-01-01T00:00:00Z" }),
  summary({ id: "app", name: "App launch", status: "completed", dueDate: "2026-02-01", createdAt: "2026-01-02T00:00:00Z" }),
  summary({ id: "social", name: "Social campaign", status: "planning", dueDate: null, createdAt: "2026-01-04T00:00:00Z", ownerId: OWNER }),
];
const ids = (list: ProjectSummary[]) => list.map((s) => s.project.id);

describe("parseProjectFilters", () => {
  it("returns the defaults for an empty query", () => {
    expect(parseProjectFilters({})).toEqual(DEFAULT_PROJECT_FILTERS);
  });

  it("reads valid values", () => {
    expect(
      parseProjectFilters({ q: " web ", status: "active", owner: OWNER, sort: "name", view: "list" }),
    ).toEqual({ q: "web", status: "active", owner: OWNER, sort: "name", view: "list" });
  });

  it("ignores values it doesn't recognise (untrusted URL input)", () => {
    expect(
      parseProjectFilters({ status: "deleted", owner: "'; drop table", sort: "random", view: "3d" }),
    ).toEqual(DEFAULT_PROJECT_FILTERS);
  });

  it("uses the first value when a parameter repeats", () => {
    expect(parseProjectFilters({ status: ["active", "archived"] }).status).toBe("active");
  });
});

describe("projectFiltersToSearch", () => {
  it("omits defaults and round-trips through the parser", () => {
    const filters = { ...DEFAULT_PROJECT_FILTERS, q: "web site", sort: "name" as const };
    const search = projectFiltersToSearch(filters);
    expect(search).toBe("?q=web+site&sort=name");
    expect(parseProjectFilters(Object.fromEntries(new URLSearchParams(search)))).toEqual(filters);
  });

  it("is empty for the defaults", () => {
    expect(projectFiltersToSearch(DEFAULT_PROJECT_FILTERS)).toBe("");
  });
});

describe("hasActiveFilters (SEARCH-03 reset link)", () => {
  it("ignores the view mode", () => {
    expect(hasActiveFilters({ ...DEFAULT_PROJECT_FILTERS, view: "list" })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_PROJECT_FILTERS, q: "x" })).toBe(true);
  });
});

describe("applyProjectFilters", () => {
  it("default order: open work first, then nearest deadline, undated last", () => {
    expect(ids(applyProjectFilters(projects, DEFAULT_PROJECT_FILTERS))).toEqual(["brand", "web", "social", "app"]);
  });

  it("PROJ-10: searches name and client, ignoring case", () => {
    expect(ids(applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, q: "BRAND" }))).toEqual(["brand"]);
    expect(ids(applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, q: "northwind" }))).toEqual(["web"]);
  });

  it("PROJ-11: filters by status and by owner", () => {
    expect(ids(applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, status: "completed" }))).toEqual(["app"]);
    expect(ids(applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, owner: OWNER }))).toEqual(["web", "social"]);
  });

  it("SEARCH-01: search and filters work together", () => {
    const result = applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, owner: OWNER, q: "social" });
    expect(ids(result)).toEqual(["social"]);
  });

  it("PROJ-12: sorts by name (case-insensitive) and by newest created", () => {
    expect(ids(applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, sort: "name" }))).toEqual([
      "app",
      "brand",
      "social",
      "web",
    ]);
    expect(ids(applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, sort: "created" }))).toEqual([
      "social",
      "web",
      "app",
      "brand",
    ]);
  });

  it("does not reorder the array it was given", () => {
    const copy = [...projects];
    applyProjectFilters(projects, { ...DEFAULT_PROJECT_FILTERS, sort: "name" });
    expect(projects).toEqual(copy);
  });
});
