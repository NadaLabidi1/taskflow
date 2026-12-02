import { describe, expect, it } from "vitest";

import {
  DEFAULT_TASK_FILTERS,
  applyTaskFilters,
  hasActiveTaskFilters,
  parseTaskFilters,
  taskFiltersToSearch,
  type TaskFilters,
} from "@/features/tasks/filters";
import { toRows } from "@/features/tasks/rows";
import { makeMember, makeProject, makeTask } from "@/test/factories";

const TODAY = "2026-03-10";
const ME = "a0000000-0000-4000-8000-000000000001";
const SARAH = "a0000000-0000-4000-8000-000000000002";
const WEB = "c0000000-0000-4000-8000-000000000001";
const BRAND = "c0000000-0000-4000-8000-000000000002";

const rows = toRows(
  [
    makeTask({ id: "late", title: "Fix login bug", projectId: WEB, assigneeId: ME, priority: "urgent", dueDate: "2026-03-08", createdAt: "2026-03-01T00:00:00Z" }),
    makeTask({ id: "today", title: "Design review", projectId: BRAND, assigneeId: SARAH, priority: "high", dueDate: TODAY, createdAt: "2026-03-02T00:00:00Z" }),
    makeTask({ id: "week", title: "write copy", projectId: WEB, assigneeId: null, priority: "low", dueDate: "2026-03-15", createdAt: "2026-03-05T00:00:00Z" }),
    makeTask({ id: "undated", title: "Archive old files", projectId: BRAND, assigneeId: ME, priority: "medium", dueDate: null, createdAt: "2026-03-04T00:00:00Z" }),
    makeTask({ id: "done", title: "Kickoff call", projectId: WEB, assigneeId: SARAH, status: "done", completedAt: "2026-03-03T00:00:00Z", dueDate: "2026-03-01", createdAt: "2026-02-20T00:00:00Z" }),
  ],
  {
    projects: [makeProject({ id: WEB }), makeProject({ id: BRAND })],
    members: [makeMember({ id: ME }), makeMember({ id: SARAH })],
    today: TODAY,
  },
);
const run = (overrides: Partial<TaskFilters>) =>
  applyTaskFilters(rows, { ...DEFAULT_TASK_FILTERS, ...overrides }, { today: TODAY, currentUserId: ME }).map((r) => r.task.id);

describe("parseTaskFilters", () => {
  it("defaults for an empty query and for garbage", () => {
    expect(parseTaskFilters({})).toEqual(DEFAULT_TASK_FILTERS);
    expect(
      parseTaskFilters({ status: "deleted", priority: "max", assignee: "x", project: "1", due: "soon", sort: "?", view: "gantt" }),
    ).toEqual(DEFAULT_TASK_FILTERS);
  });

  it("reads valid values, including 'me' and 'none' for the assignee", () => {
    expect(parseTaskFilters({ assignee: "me" }).assignee).toBe("me");
    expect(parseTaskFilters({ assignee: "none" }).assignee).toBe("none");
    expect(parseTaskFilters({ assignee: SARAH, project: WEB, due: "week", sort: "priority", view: "board" })).toMatchObject({
      assignee: SARAH,
      project: WEB,
      due: "week",
      sort: "priority",
      view: "board",
    });
  });

  it("round-trips through the URL, leaving defaults out", () => {
    const filters = { ...DEFAULT_TASK_FILTERS, q: "bug", priority: "urgent" as const };
    const search = taskFiltersToSearch(filters);
    expect(search).toBe("?q=bug&priority=urgent");
    expect(parseTaskFilters(Object.fromEntries(new URLSearchParams(search)))).toEqual(filters);
    expect(hasActiveTaskFilters(filters)).toBe(true);
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, view: "board" })).toBe(false);
  });
});

describe("applyTaskFilters", () => {
  it("default: every task, nearest deadline first, undated last", () => {
    expect(run({})).toEqual(["done", "late", "today", "week", "undated"]);
  });

  it("TASK-12: searches titles, ignoring case", () => {
    expect(run({ q: "WRITE" })).toEqual(["week"]);
  });

  it("filters by status, priority and project", () => {
    expect(run({ status: "done" })).toEqual(["done"]);
    expect(run({ priority: "urgent" })).toEqual(["late"]);
    expect(run({ project: BRAND })).toEqual(["today", "undated"]);
  });

  it("filters by assignee: me, unassigned, or a teammate", () => {
    expect(run({ assignee: "me" })).toEqual(["late", "undated"]);
    expect(run({ assignee: "none" })).toEqual(["week"]);
    expect(run({ assignee: SARAH })).toEqual(["done", "today"]);
  });

  it("filters by due date using the PRD rules", () => {
    expect(run({ due: "overdue" })).toEqual(["late"]); // done-but-late is not overdue
    expect(run({ due: "today" })).toEqual(["today"]);
    expect(run({ due: "week" })).toEqual(["today", "week"]);
    expect(run({ due: "none" })).toEqual(["undated"]);
  });

  it("SEARCH-01: combines everything", () => {
    expect(run({ assignee: "me", project: WEB, q: "bug" })).toEqual(["late"]);
  });

  it("sorts by priority, newest, and title", () => {
    expect(run({ sort: "priority" })).toEqual(["late", "today", "done", "undated", "week"]);
    expect(run({ sort: "created" })).toEqual(["week", "undated", "today", "late", "done"]);
    expect(run({ sort: "title" })).toEqual(["undated", "today", "late", "done", "week"]);
  });
});
