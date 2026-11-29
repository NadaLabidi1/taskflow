import { describe, expect, it } from "vitest";

import {
  completionRate,
  isActiveProject,
  isCompleted,
  isOpenProject,
  isOverdue,
  isUpcoming,
  projectProgress,
  tasksInUnarchivedProjects,
} from "@/lib/business-rules";
import { makeProject, makeTask } from "@/test/factories";
import { PROJECT_STATUSES, TASK_STATUSES } from "@/types/domain";

const TODAY = "2026-03-10";

describe("isCompleted (PRD §13: Done means completed)", () => {
  it.each(TASK_STATUSES)("%s", (status) => {
    expect(isCompleted(makeTask({ status }))).toBe(status === "done");
  });
});

describe("isOverdue (PRD §13)", () => {
  it("is overdue when due before today and not Done", () => {
    expect(isOverdue(makeTask({ dueDate: "2026-03-09" }), TODAY)).toBe(true);
  });

  it("is not overdue on the due date itself", () => {
    expect(isOverdue(makeTask({ dueDate: TODAY }), TODAY)).toBe(false);
  });

  it("is never overdue without a due date", () => {
    expect(isOverdue(makeTask({ dueDate: null }), TODAY)).toBe(false);
  });

  it("is never overdue once Done, however late", () => {
    expect(isOverdue(makeTask({ dueDate: "2025-01-01", status: "done" }), TODAY)).toBe(false);
  });

  it.each(["todo", "in_progress", "in_review"] as const)("counts %s as not done", (status) => {
    expect(isOverdue(makeTask({ dueDate: "2026-03-01", status }), TODAY)).toBe(true);
  });

  it("compares across month and year boundaries", () => {
    expect(isOverdue(makeTask({ dueDate: "2025-12-31" }), "2026-01-01")).toBe(true);
  });
});

describe("isUpcoming (PRD §13: due within the next seven days)", () => {
  it("includes today", () => {
    expect(isUpcoming(makeTask({ dueDate: TODAY }), TODAY)).toBe(true);
  });

  it("includes exactly seven days from today", () => {
    expect(isUpcoming(makeTask({ dueDate: "2026-03-17" }), TODAY)).toBe(true);
  });

  it("excludes eight days from today", () => {
    expect(isUpcoming(makeTask({ dueDate: "2026-03-18" }), TODAY)).toBe(false);
  });

  it("excludes overdue tasks", () => {
    expect(isUpcoming(makeTask({ dueDate: "2026-03-09" }), TODAY)).toBe(false);
  });

  it("excludes Done tasks and tasks without a due date", () => {
    expect(isUpcoming(makeTask({ dueDate: TODAY, status: "done" }), TODAY)).toBe(false);
    expect(isUpcoming(makeTask({ dueDate: null }), TODAY)).toBe(false);
  });
});

describe("completionRate (PRD §14)", () => {
  it("is 0, not NaN, when there are no tasks", () => {
    expect(completionRate([])).toBe(0);
  });

  it("is completed ÷ total", () => {
    const tasks = [
      makeTask({ status: "done" }),
      makeTask({ status: "done" }),
      makeTask({ status: "in_review" }),
      makeTask({ status: "todo" }),
    ];
    expect(completionRate(tasks)).toBe(0.5);
  });

  it("does not count In Review as completed", () => {
    expect(completionRate([makeTask({ status: "in_review" })])).toBe(0);
  });
});

describe("projectProgress (PRD §13)", () => {
  it("is 0% for a project with no tasks", () => {
    expect(projectProgress("p1", [makeTask({ projectId: "p2", status: "done" })])).toEqual({
      total: 0,
      done: 0,
      progress: 0,
    });
  });

  it("only counts the project's own tasks", () => {
    const tasks = [
      makeTask({ projectId: "p1", status: "done" }),
      makeTask({ projectId: "p1", status: "todo" }),
      makeTask({ projectId: "p1", status: "todo" }),
      makeTask({ projectId: "p2", status: "done" }),
    ];
    const result = projectProgress("p1", tasks);
    expect(result.total).toBe(3);
    expect(result.done).toBe(1);
    expect(result.progress).toBeCloseTo(1 / 3);
  });

  it("is 100% when every task is Done", () => {
    expect(projectProgress("p1", [makeTask({ status: "done" })]).progress).toBe(1);
  });
});

describe("project status rules (PRD §13, §14)", () => {
  it("only Active counts as an active project", () => {
    const active = PROJECT_STATUSES.filter((status) => isActiveProject(makeProject({ status })));
    expect(active).toEqual(["active"]);
  });

  it("completed and archived projects have no work left", () => {
    const open = PROJECT_STATUSES.filter((status) => isOpenProject(makeProject({ status })));
    expect(open).toEqual(["planning", "active", "on_hold"]);
  });

  it("drops tasks of archived projects from workspace metrics", () => {
    const projects = [makeProject({ id: "p1" }), makeProject({ id: "p2", status: "archived" })];
    const tasks = [makeTask({ id: "a", projectId: "p1" }), makeTask({ id: "b", projectId: "p2" })];
    expect(tasksInUnarchivedProjects(tasks, projects).map((t) => t.id)).toEqual(["a"]);
  });

  it("keeps tasks of completed projects", () => {
    const projects = [makeProject({ id: "p1", status: "completed" })];
    expect(tasksInUnarchivedProjects([makeTask({ projectId: "p1" })], projects)).toHaveLength(1);
  });
});
