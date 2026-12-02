import { describe, expect, it } from "vitest";

import { toActivity, toMember, toProject, toTask } from "@/features/workspace/mappers";

describe("toMember", () => {
  const row = {
    user_id: "u1",
    role: "admin" as const,
    profile: { full_name: "Sarah Chen", email: "sarah@example.com", job_title: "Project Manager", avatar_url: null },
  };

  it("combines membership and profile", () => {
    expect(toMember(row)).toEqual({
      id: "u1",
      name: "Sarah Chen",
      email: "sarah@example.com",
      jobTitle: "Project Manager",
      role: "admin",
      avatarUrl: null,
      initials: "SC",
    });
  });

  it("falls back to the email when the name is empty", () => {
    const member = toMember({ ...row, profile: { ...row.profile, full_name: "" } });
    expect(member.name).toBe("sarah@example.com");
    expect(member.initials).toBe("SA");
  });

  it("stays readable if the profile is missing", () => {
    const member = toMember({ ...row, profile: null });
    expect(member.name).toBe("Unknown member");
    expect(member.initials).toHaveLength(2);
  });
});

describe("toProject", () => {
  it("renames columns and keeps dates as calendar dates", () => {
    const project = toProject({
      id: "p1",
      name: "Website Redesign",
      description: null,
      client_name: "Northwind Coffee Co.",
      status: "active",
      start_date: "2026-01-05",
      due_date: null,
      owner_id: null,
      color: "blue",
      created_at: "2026-01-01T09:00:00+00:00",
      updated_at: "2026-01-02T09:00:00+00:00",
    });
    expect(project).toMatchObject({
      clientName: "Northwind Coffee Co.",
      startDate: "2026-01-05",
      dueDate: null,
      ownerId: null,
      createdAt: "2026-01-01T09:00:00+00:00",
    });
  });
});

describe("toTask", () => {
  it("maps every column", () => {
    const task = toTask({
      id: "t1",
      title: "Logo concepts",
      description: "Three concepts",
      project_id: "p1",
      assignee_id: "u1",
      created_by: "u2",
      status: "done",
      priority: "urgent",
      due_date: "2026-03-08",
      created_at: "2026-03-01T09:00:00+00:00",
      updated_at: "2026-03-09T09:00:00+00:00",
      completed_at: "2026-03-09T09:00:00+00:00",
    });
    expect(task).toEqual({
      id: "t1",
      title: "Logo concepts",
      description: "Three concepts",
      projectId: "p1",
      assigneeId: "u1",
      createdById: "u2",
      status: "done",
      priority: "urgent",
      dueDate: "2026-03-08",
      createdAt: "2026-03-01T09:00:00+00:00",
      updatedAt: "2026-03-09T09:00:00+00:00",
      completedAt: "2026-03-09T09:00:00+00:00",
    });
  });
});

describe("toActivity", () => {
  it("keeps history whose project was deleted", () => {
    const event = toActivity({
      id: "a1",
      actor_id: null,
      action: "project_archived",
      entity_type: "project",
      entity_id: "p-gone",
      project_id: null,
      task_id: null,
      description: "Archived project “Old work”",
      created_at: "2026-03-01T09:00:00+00:00",
    });
    expect(event).toMatchObject({ actorId: null, projectId: null, description: "Archived project “Old work”" });
  });
});
