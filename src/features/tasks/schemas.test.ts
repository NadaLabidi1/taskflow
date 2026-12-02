import { describe, expect, it } from "vitest";

import { emptyTaskForm, taskFormSchema, toTaskColumns } from "@/features/tasks/schemas";

const PROJECT = "c0000000-0000-4000-8000-000000000001";
const valid = { ...emptyTaskForm(PROJECT), title: "Design homepage" };
const fieldsWithErrors = (input: unknown) => {
  const result = taskFormSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
};

describe("taskFormSchema", () => {
  it("accepts a task with a title and a project", () => {
    expect(taskFormSchema.safeParse(valid).success).toBe(true);
  });

  it("TASK-01: requires a title", () => {
    expect(fieldsWithErrors({ ...valid, title: "  " })).toEqual(["title"]);
  });

  it("TASK-02: requires a project", () => {
    expect(fieldsWithErrors({ ...valid, projectId: "" })).toEqual(["projectId"]);
  });

  it("rejects unknown statuses and priorities, and malformed people or dates", () => {
    expect(fieldsWithErrors({ ...valid, status: "blocked" })).toEqual(["status"]);
    expect(fieldsWithErrors({ ...valid, priority: "critical" })).toEqual(["priority"]);
    expect(fieldsWithErrors({ ...valid, assigneeId: "sarah" })).toEqual(["assigneeId"]);
    expect(fieldsWithErrors({ ...valid, dueDate: "next friday" })).toEqual(["dueDate"]);
  });
});

describe("toTaskColumns", () => {
  it("TASK-07: an empty due date and assignee are stored as NULL", () => {
    expect(toTaskColumns(taskFormSchema.parse(valid))).toEqual({
      title: "Design homepage",
      description: null,
      project_id: PROJECT,
      status: "todo",
      priority: "medium",
      assignee_id: null,
      due_date: null,
    });
  });
});
