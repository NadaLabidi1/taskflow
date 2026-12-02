"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import { taskFormSchema, taskStatusSchema, toTaskColumns } from "@/features/tasks/schemas";
import type { ActionResult } from "@/lib/action-result";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Task mutations (TASK-04 to TASK-09). Same layering as projects:
//   Zod (shape) → session/role (clear messages) → database (RLS, composite
//   FKs, constraints). Permission model, approved 2026-11-29:
//   any member creates and edits any task in their workspace; only the task's
//   creator, an owner or an admin may delete it.
// Activity (TASK-11) and notifications are written by database triggers.

const taskId = z.uuid();
const NOT_FOUND = "That task no longer exists.";

function dbErrorMessage(error: PostgrestError): string {
  switch (error.code) {
    case "23503":
      // Composite FKs: project in another workspace, or assignee not a member.
      return "The project or assignee doesn't belong to this workspace.";
    case "23514":
      return "Some values aren't allowed. Check the form and try again.";
    case "42501":
      return "You don't have permission to do that.";
    default:
      return "Something went wrong while saving. Please try again.";
  }
}

const invalid = (error: z.ZodError): ActionResult<never> => ({
  ok: false,
  error: "Please fix the highlighted fields.",
  fieldErrors: z.flattenError(error).fieldErrors,
});

export async function createTask(values: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = taskFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { user, workspace } = await requireSession();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      ...toTaskColumns(parsed.data),
      // Never from the browser: the session decides who and where.
      workspace_id: workspace.id,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };

  refresh();
  return { ok: true, data: { id: data.id } };
}

export async function updateTask(id: unknown, values: unknown): Promise<ActionResult> {
  const parsedId = taskId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: NOT_FOUND };
  const parsed = taskFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { workspace } = await requireSession();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update(toTaskColumns(parsed.data))
    .eq("id", parsedId.data)
    .eq("workspace_id", workspace.id)
    .select("id");
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (data.length === 0) return { ok: false, error: NOT_FOUND };

  refresh();
  return { ok: true, data: undefined };
}

/** TASK-04: the quick status change (task page now, Kanban columns in M10). */
export async function updateTaskStatus(id: unknown, status: unknown): Promise<ActionResult> {
  const parsedId = taskId.safeParse(id);
  const parsedStatus = taskStatusSchema.safeParse(status);
  if (!parsedId.success) return { ok: false, error: NOT_FOUND };
  if (!parsedStatus.success) return { ok: false, error: "That isn't a valid status." };
  const { workspace } = await requireSession();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    // completed_at follows automatically (database trigger).
    .update({ status: parsedStatus.data })
    .eq("id", parsedId.data)
    .eq("workspace_id", workspace.id)
    .select("id");
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (data.length === 0) return { ok: false, error: NOT_FOUND };

  refresh();
  return { ok: true, data: undefined };
}

/** TASK-09: permanent; the UI confirms first. Comments go with it. */
export async function deleteTask(id: unknown, returnTo: unknown): Promise<ActionResult> {
  const parsedId = taskId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: NOT_FOUND };
  const { user, workspace } = await requireSession();

  const supabase = await createClient();
  // Read first so a refusal gets a real reason instead of "0 rows deleted".
  const { data: task, error: readError } = await supabase
    .from("tasks")
    .select("id, project_id, created_by")
    .eq("id", parsedId.data)
    .eq("workspace_id", workspace.id)
    .maybeSingle();
  if (readError) return { ok: false, error: dbErrorMessage(readError) };
  if (!task) return { ok: false, error: NOT_FOUND };
  if (user.role === "member" && task.created_by !== user.id) {
    return { ok: false, error: "Only the person who created this task, an owner or an admin can delete it." };
  }

  const { data, error } = await supabase.from("tasks").delete().eq("id", task.id).select("id");
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (data.length === 0) return { ok: false, error: "You don't have permission to delete this task." };

  // Back to where they came from, or to the task's project.
  const destination =
    typeof returnTo === "string" &&
    /^\/(tasks|my-tasks|projects)(\/|\?|$)/.test(returnTo) &&
    !returnTo.includes(task.id) // never back to the page of what was just deleted
      ? returnTo
      : `/projects/${task.project_id}`;
  redirect(destination);
}
