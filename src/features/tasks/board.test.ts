import { describe, expect, it } from "vitest";

import { groupByStatus, moveTask, statusFromDropTarget } from "@/features/tasks/board";
import { inMyTaskView, parseMyTaskView } from "@/features/tasks/my-tasks";
import { toRows } from "@/features/tasks/rows";
import { makeMember, makeProject, makeTask } from "@/test/factories";

const TODAY = "2026-03-10";
const rows = toRows(
  [
    makeTask({ id: "a", status: "todo", dueDate: "2026-03-01" }), // overdue
    makeTask({ id: "b", status: "in_progress", dueDate: TODAY }),
    makeTask({ id: "c", status: "done", dueDate: "2026-03-02", completedAt: "2026-03-02T10:00:00Z" }),
    makeTask({ id: "d", status: "todo", dueDate: "2026-03-14" }),
  ],
  { projects: [makeProject()], members: [makeMember()], today: TODAY },
);

describe("groupByStatus (KAN-01)", () => {
  it("puts every task in exactly one column, including empty ones", () => {
    const columns = groupByStatus(rows);
    expect(Object.keys(columns)).toEqual(["todo", "in_progress", "in_review", "done"]);
    expect(columns.todo.map((r) => r.task.id)).toEqual(["a", "d"]);
    expect(columns.in_review).toEqual([]); // KAN-05
    expect(Object.values(columns).flat()).toHaveLength(rows.length);
  });
});

describe("moveTask (optimistic KAN-02)", () => {
  it("changes only the moved task's status", () => {
    const moved = moveTask(rows, "a", "in_review");
    expect(moved.find((r) => r.task.id === "a")?.task.status).toBe("in_review");
    expect(moved.filter((r) => r.task.id !== "a")).toEqual(rows.filter((r) => r.task.id !== "a"));
  });

  it("a task moved to Done is no longer overdue", () => {
    const moved = moveTask(rows, "a", "done");
    expect(moved.find((r) => r.task.id === "a")?.isOverdue).toBe(false);
  });

  it("returns the same row object when nothing changes", () => {
    expect(moveTask(rows, "b", "in_progress")[1]).toBe(rows[1]);
    expect(moveTask(rows, "missing", "done")).toEqual(rows);
  });
});

describe("statusFromDropTarget", () => {
  it("accepts column ids only", () => {
    expect(statusFromDropTarget("done")).toBe("done");
    expect(statusFromDropTarget("archived")).toBeNull();
    expect(statusFromDropTarget(undefined)).toBeNull();
    expect(statusFromDropTarget(42)).toBeNull();
  });
});

describe("My Tasks views (PRD §9.8)", () => {
  const ids = (view: Parameters<typeof inMyTaskView>[1]) =>
    rows.filter((r) => inMyTaskView(r, view, TODAY)).map((r) => r.task.id);

  it("splits work into today, upcoming, overdue and completed", () => {
    expect(ids("all").toSorted()).toEqual(["a", "b", "c", "d"]); // rows come sorted by deadline
    expect(ids("today")).toEqual(["b"]);
    expect(ids("upcoming")).toEqual(["b", "d"]);
    expect(ids("overdue")).toEqual(["a"]); // MYTASK-03
    expect(ids("completed")).toEqual(["c"]);
  });

  it("parses ?show= defensively", () => {
    expect(parseMyTaskView("overdue")).toBe("overdue");
    expect(parseMyTaskView(["today", "all"])).toBe("today");
    expect(parseMyTaskView("toString")).toBe("all"); // not an own key
    expect(parseMyTaskView(undefined)).toBe("all");
  });
});
