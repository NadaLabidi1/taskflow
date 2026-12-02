import * as z from "zod";

import { TASK_PRIORITIES, TASK_STATUSES } from "@/types/domain";

// The task form schema, shared by React Hook Form (browser) and the Server
// Actions (the real check). Inputs hold strings; "" means "not set".

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: "Give the task a title." }) // TASK-01
    .max(200, { error: "Use at most 200 characters." }),
  description: z.string().trim().max(10000, { error: "Use at most 10,000 characters." }),
  // TASK-02: every task belongs to a project.
  projectId: z.uuid({ error: "Choose a project." }),
  status: z.enum(TASK_STATUSES, { error: "Choose a status." }),
  priority: z.enum(TASK_PRIORITIES, { error: "Choose a priority." }), // TASK-06
  // TEAM-03: the database also checks the assignee is a workspace member.
  assigneeId: z.union([z.literal(""), z.uuid({ error: "Choose someone from the team." })]),
  // TASK-07: a due date can be set or removed.
  dueDate: z.union([z.literal(""), z.iso.date({ error: "Enter a valid date." })]),
});

export type TaskFormValues = z.input<typeof taskFormSchema>;

export const emptyTaskForm = (projectId = ""): TaskFormValues => ({
  title: "",
  description: "",
  projectId,
  status: "todo",
  priority: "medium",
  assigneeId: "",
  dueDate: "",
});

/** Parsed form values → the task columns a client may write. */
export function toTaskColumns(values: z.output<typeof taskFormSchema>) {
  const orNull = <T extends string>(value: T) => (value === "" ? null : (value as Exclude<T, "">));
  return {
    title: values.title,
    description: orNull(values.description),
    project_id: values.projectId,
    status: values.status,
    priority: values.priority,
    assignee_id: orNull(values.assigneeId),
    due_date: orNull(values.dueDate),
  };
}

export const taskStatusSchema = z.enum(TASK_STATUSES);
