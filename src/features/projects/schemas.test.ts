import { describe, expect, it } from "vitest";

import { EMPTY_PROJECT_FORM, projectFormSchema, toProjectColumns } from "@/features/projects/schemas";

const valid = { ...EMPTY_PROJECT_FORM, name: "Website Redesign" };
const errorsFor = (input: unknown) => {
  const result = projectFormSchema.safeParse(input);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("projectFormSchema", () => {
  it("accepts a project with only a name", () => {
    expect(projectFormSchema.safeParse(valid).success).toBe(true);
  });

  it("PROJ-02: requires a name, ignoring surrounding spaces", () => {
    expect(errorsFor({ ...valid, name: "   " })).toHaveProperty("name");
    expect(projectFormSchema.parse({ ...valid, name: "  Brand  " }).name).toBe("Brand");
  });

  it("PROJ-03: the due date can't be before the start date", () => {
    expect(errorsFor({ ...valid, startDate: "2026-05-10", dueDate: "2026-05-01" })).toHaveProperty("dueDate");
    expect(projectFormSchema.safeParse({ ...valid, startDate: "2026-05-01", dueDate: "2026-05-01" }).success).toBe(true);
    // Either date alone is fine.
    expect(projectFormSchema.safeParse({ ...valid, dueDate: "2026-05-01" }).success).toBe(true);
  });

  it("rejects malformed dates, statuses, colours and owners", () => {
    expect(errorsFor({ ...valid, dueDate: "2026-02-30" })).toHaveProperty("dueDate");
    expect(errorsFor({ ...valid, status: "deleted" })).toHaveProperty("status");
    expect(errorsFor({ ...valid, color: "#ff0000" })).toHaveProperty("color");
    expect(errorsFor({ ...valid, ownerId: "not-a-uuid" })).toHaveProperty("ownerId");
  });
});

describe("toProjectColumns", () => {
  it("stores empty optional fields as NULL", () => {
    expect(toProjectColumns(projectFormSchema.parse(valid))).toEqual({
      name: "Website Redesign",
      client_name: null,
      description: null,
      status: "planning",
      start_date: null,
      due_date: null,
      owner_id: null,
      color: null,
    });
  });
});
