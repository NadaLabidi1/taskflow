import { describe, expect, it } from "vitest";

import { buildDashboardData } from "@/features/dashboard/metrics";
import { createSampleData } from "@/lib/sample-data";

// The demo data must obey the same rules the database will enforce in M5, so
// it can become supabase/seed.sql without surprises.

const NOW = new Date("2026-03-10T12:00:00.000Z");
const TODAY = "2026-03-10";
const data = createSampleData(NOW, TODAY);

describe("Pixel Studio sample data", () => {
  it("contains the PRD §20 demo projects", () => {
    expect(data.workspace.name).toBe("Pixel Studio");
    const names = data.projects.map((p) => p.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "Website Redesign",
        "Brand Identity",
        "Social Media Campaign",
        "Mobile App Landing Page",
      ]),
    );
  });

  it("has unique ids", () => {
    for (const list of [data.members, data.projects, data.tasks, data.activity]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("only references records that exist", () => {
    const members = new Set(data.members.map((m) => m.id));
    const projects = new Set(data.projects.map((p) => p.id));
    const tasks = new Set(data.tasks.map((t) => t.id));
    for (const p of data.projects) if (p.ownerId) expect(members).toContain(p.ownerId);
    for (const t of data.tasks) {
      expect(projects).toContain(t.projectId);
      if (t.assigneeId) expect(members).toContain(t.assigneeId);
      if (t.createdById) expect(members).toContain(t.createdById);
    }
    for (const a of data.activity) {
      expect(projects).toContain(a.projectId);
      if (a.taskId) expect(tasks).toContain(a.taskId);
      if (a.actorId) expect(members).toContain(a.actorId);
    }
  });

  it("never has a project due before it starts (PROJ-03)", () => {
    for (const p of data.projects) {
      if (p.startDate && p.dueDate) expect(p.dueDate >= p.startDate).toBe(true);
    }
  });

  it("sets completedAt exactly when a task is Done", () => {
    for (const t of data.tasks) expect(t.completedAt !== null).toBe(t.status === "done");
  });

  it("has exactly one owner", () => {
    expect(data.members.filter((m) => m.role === "owner")).toHaveLength(1);
  });

  it("makes the dashboard meaningful: overdue, upcoming and recent work exist", () => {
    const { kpis, deadlines, weeklyCompletions } = buildDashboardData({
      now: NOW,
      today: TODAY,
      timeZone: "UTC",
      ...data,
    });
    expect(kpis.activeProjects).toBeGreaterThan(0);
    expect(kpis.overdueTasks).toBeGreaterThan(0);
    expect(deadlines.some((d) => !d.isOverdue)).toBe(true);
    expect(kpis.completedLast7Days).toBeGreaterThan(0);
    expect(weeklyCompletions.filter((w) => w.completed > 0).length).toBeGreaterThanOrEqual(4);
  });
});
