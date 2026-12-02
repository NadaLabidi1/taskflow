import { describe, expect, it } from "vitest";

import { buildDashboardData, type DashboardInput } from "@/features/dashboard/metrics";
import { makeActivity, makeMember, makeProject, makeTask } from "@/test/factories";

const NOW = new Date("2026-03-10T12:00:00.000Z"); // a Tuesday
const TODAY = "2026-03-10";

function build(overrides: Partial<DashboardInput> = {}) {
  return buildDashboardData({
    now: NOW,
    today: TODAY,
    timeZone: "UTC",
    members: [makeMember({ id: "m1" }), makeMember({ id: "m2" })],
    projects: [makeProject({ id: "p1" })],
    tasks: [],
    activity: [],
    ...overrides,
  });
}

describe("dashboard KPIs (PRD §9.3 B, §14)", () => {
  it("is all zeros for an empty workspace, with no NaN", () => {
    const { kpis } = build({ projects: [] });
    expect(kpis).toMatchObject({
      activeProjects: 0,
      totalTasks: 0,
      completedTasks: 0,
      completionRate: 0,
      overdueTasks: 0,
    });
  });

  it("counts only Active projects as active", () => {
    const projects = (["planning", "active", "active", "on_hold", "completed", "archived"] as const).map(
      (status, i) => makeProject({ id: `p${i}`, status }),
    );
    const { kpis } = build({ projects });
    expect(kpis.activeProjects).toBe(2);
    expect(kpis.onHoldProjects).toBe(1);
  });

  it("computes totals, completion and overdue from tasks", () => {
    const tasks = [
      makeTask({ id: "a", status: "done", completedAt: "2026-03-09T10:00:00.000Z" }),
      makeTask({ id: "b", status: "todo", dueDate: "2026-03-01" }), // overdue
      makeTask({ id: "c", status: "in_progress", dueDate: TODAY, assigneeId: "m1" }), // due today
      makeTask({ id: "d", status: "in_review", dueDate: "2026-03-20", assigneeId: "m2" }),
    ];
    const { kpis } = build({ tasks });
    expect(kpis.totalTasks).toBe(4);
    expect(kpis.completedTasks).toBe(1);
    expect(kpis.completionRate).toBe(0.25);
    expect(kpis.openTasks).toBe(3);
    expect(kpis.unassignedOpenTasks).toBe(1);
    expect(kpis.overdueTasks).toBe(1);
    expect(kpis.dueToday).toBe(1);
  });

  it("leaves tasks of archived projects out of every metric", () => {
    const projects = [makeProject({ id: "p1" }), makeProject({ id: "old", status: "archived" })];
    const tasks = [
      makeTask({ id: "a", projectId: "p1" }),
      makeTask({ id: "b", projectId: "old", dueDate: "2026-01-01" }),
    ];
    const { kpis, deadlines } = build({ projects, tasks });
    expect(kpis.totalTasks).toBe(1);
    expect(kpis.overdueTasks).toBe(0);
    expect(deadlines).toHaveLength(0);
  });

  it("splits completions into the last 7 days and the 7 before", () => {
    const done = (id: string, at: string) => makeTask({ id, status: "done", completedAt: at });
    const tasks = [
      done("a", "2026-03-10T08:00:00.000Z"), // today
      done("b", "2026-03-04T08:00:00.000Z"), // 6 days ago
      done("c", "2026-03-03T08:00:00.000Z"), // 7 days ago: previous window
      done("d", "2026-02-24T08:00:00.000Z"), // 14 days ago: outside both
    ];
    const { kpis } = build({ tasks });
    expect(kpis.completedLast7Days).toBe(2);
    expect(kpis.completedPrevious7Days).toBe(1);
  });

  it("dates completions in the viewer's timezone", () => {
    // 23:30 UTC on Mar 3 is already Mar 4 in Paris: 7 days ago in UTC, 6 in Paris,
    // so the same completion falls in a different window.
    const tasks = [makeTask({ status: "done", completedAt: "2026-03-03T23:30:00.000Z" })];
    const utc = build({ tasks }).kpis;
    const paris = build({ tasks, timeZone: "Europe/Paris" }).kpis;
    expect([utc.completedLast7Days, utc.completedPrevious7Days]).toEqual([0, 1]);
    expect([paris.completedLast7Days, paris.completedPrevious7Days]).toEqual([1, 0]);

    // Sunday 23:30 UTC is Monday in Paris: the chart puts it in the next week.
    const sunday = [makeTask({ status: "done", completedAt: "2026-03-08T23:30:00.000Z" })];
    const week = (tz: string) =>
      build({ tasks: sunday, timeZone: tz }).weeklyCompletions.find((w) => w.completed > 0)?.weekStart;
    expect(week("UTC")).toBe("2026-03-02");
    expect(week("Europe/Paris")).toBe("2026-03-09");
  });
});

describe("weekly completions chart", () => {
  it("shows 8 Monday-based weeks ending with the current one", () => {
    const { weeklyCompletions } = build();
    expect(weeklyCompletions).toHaveLength(8);
    expect(weeklyCompletions.at(-1)).toMatchObject({ weekStart: "2026-03-09", isCurrentWeek: true });
    expect(weeklyCompletions[0].weekStart).toBe("2026-01-19");
  });
});

describe("project progress panel (PRD §9.3 D)", () => {
  it("shows open projects only, nearest deadline first, undated last", () => {
    const projects = [
      makeProject({ id: "late", dueDate: "2026-06-01" }),
      makeProject({ id: "none", dueDate: null, status: "planning" }),
      makeProject({ id: "soon", dueDate: "2026-03-20", status: "on_hold" }),
      makeProject({ id: "done", status: "completed" }),
      makeProject({ id: "gone", status: "archived" }),
    ];
    const ids = build({ projects }).projectProgress.map((p) => p.project.id);
    expect(ids).toEqual(["soon", "late", "none"]);
  });

  it("uses task completion for progress, 0% with no tasks", () => {
    const projects = [makeProject({ id: "p1" }), makeProject({ id: "empty" })];
    const tasks = [
      makeTask({ id: "a", projectId: "p1", status: "done" }),
      makeTask({ id: "b", projectId: "p1", status: "todo", dueDate: "2026-03-01" }),
    ];
    const [p1, empty] = build({ projects, tasks }).projectProgress;
    expect(p1).toMatchObject({ totalTasks: 2, doneTasks: 1, progress: 0.5, overdueTasks: 1 });
    expect(empty).toMatchObject({ totalTasks: 0, progress: 0 });
  });
});

describe("deadlines panel (PRD §9.3 E)", () => {
  it("lists overdue then upcoming tasks, ignoring Done and far-off work", () => {
    const tasks = [
      makeTask({ id: "far", dueDate: "2026-03-18" }), // 8 days out
      makeTask({ id: "week", dueDate: "2026-03-17" }), // exactly 7 days
      makeTask({ id: "late", dueDate: "2026-03-08" }),
      makeTask({ id: "done", dueDate: "2026-03-11", status: "done" }),
      makeTask({ id: "today-low", dueDate: TODAY, priority: "low" }),
      makeTask({ id: "today-urgent", dueDate: TODAY, priority: "urgent" }),
      makeTask({ id: "undated", dueDate: null }),
    ];
    const deadlines = build({ tasks }).deadlines;
    expect(deadlines.map((d) => d.task.id)).toEqual(["late", "today-urgent", "today-low", "week"]);
    expect(deadlines.map((d) => d.isOverdue)).toEqual([true, false, false, false]);
  });

  it("caps the list at 6", () => {
    const tasks = Array.from({ length: 9 }, (_, i) => makeTask({ id: `t${i}`, dueDate: TODAY }));
    expect(build({ tasks }).deadlines).toHaveLength(6);
  });
});

describe("recent activity (PRD §9.3 F, ACT-03)", () => {
  it("is newest first and capped at 6", () => {
    const activity = Array.from({ length: 8 }, (_, i) =>
      makeActivity({ id: `a${i}`, createdAt: `2026-03-0${i + 1}T10:00:00.000Z` }),
    );
    const ids = build({ activity, tasks: [makeTask()] }).activity.map((a) => a.event.id);
    expect(ids).toEqual(["a7", "a6", "a5", "a4", "a3", "a2"]);
  });

  it("keeps events whose actor has left the workspace", () => {
    const [item] = build({ activity: [makeActivity({ actorId: null })] }).activity;
    expect(item.actor).toBeNull();
  });

  it("keeps events about deleted projects and tasks instead of crashing", () => {
    const activity = [
      makeActivity({ id: "a", projectId: "deleted-project", taskId: "deleted-task" }),
      makeActivity({ id: "b", actorId: "someone-who-left" }),
    ];
    const items = build({ activity }).activity;
    expect(items).toHaveLength(2);
    const deleted = items.find((i) => i.event.id === "a")!;
    expect(deleted.project).toBeNull();
    expect(deleted.task).toBeNull();
    expect(items.find((i) => i.event.id === "b")!.actor).toBeNull();
  });
});

describe("empty workspace (DASH-02)", () => {
  it("is flagged so the dashboard can show guidance instead of zeros", () => {
    expect(build({ projects: [] }).isEmpty).toBe(true);
    expect(build().isEmpty).toBe(false);
  });
});
