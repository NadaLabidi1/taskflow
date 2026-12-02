import type { ActivityEvent, Member, Project, Task } from "@/types/domain";

// Test-only builders: a valid record with sensible defaults, overridden per
// test. Each test states only the fields it is about, which keeps intent clear.

const T0 = "2026-01-01T09:00:00.000Z";

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "A task",
    description: null,
    projectId: "p1",
    assigneeId: null,
    createdById: "m1",
    status: "todo",
    priority: "medium",
    dueDate: null,
    createdAt: T0,
    updatedAt: T0,
    completedAt: null,
    ...overrides,
  };
}

export function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "p1",
    name: "A project",
    description: null,
    clientName: null,
    status: "active",
    startDate: null,
    dueDate: null,
    ownerId: "m1",
    color: null,
    createdAt: T0,
    updatedAt: T0,
    ...overrides,
  };
}

export function makeMember(overrides: Partial<Member> = {}): Member {
  return {
    id: "m1",
    name: "Test Person",
    email: "test@example.com",
    jobTitle: null,
    role: "member",
    avatarUrl: null,
    initials: "TP",
    ...overrides,
  };
}

export function makeActivity(overrides: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id: "a1",
    actorId: "m1",
    action: "task_created",
    entityType: "task",
    entityId: "t1",
    projectId: "p1",
    taskId: "t1",
    description: "Created task “A task”",
    createdAt: T0,
    ...overrides,
  };
}
