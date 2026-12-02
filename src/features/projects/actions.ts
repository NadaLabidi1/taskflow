"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import { projectFormSchema, toProjectColumns } from "@/features/projects/schemas";
import type { ActionResult } from "@/lib/action-result";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Project mutations (PROJ-01, 04, 05, archive). Three layers of protection,
// each with its own job:
//   1. Zod: the payload has the right shape (Server Actions are public
//      endpoints, so we never trust what the browser sends).
//   2. Role check here: a clear message for members instead of a silent no-op.
//   3. The database: RLS (owners/admins only), the composite FK (the owner
//      must be a member), and constraints (due date ≥ start date). Even if 1
//      and 2 had a bug, 3 would refuse.

const NOT_ALLOWED = "Only workspace owners and admins can manage projects.";
const projectId = z.uuid();

type Manager = SessionContext;

/** The session, if the user may manage projects; otherwise a ready-made error. */
async function requireManager(): Promise<{ ok: true; session: Manager } | { ok: false; error: string }> {
  const session = await requireSession();
  if (session.user.role === "member") return { ok: false, error: NOT_ALLOWED };
  return { ok: true, session };
}

/** Database errors → messages a person can act on. Unknown ones stay generic. */
function dbErrorMessage(error: PostgrestError): string {
  switch (error.code) {
    case "23503":
      return "The chosen owner isn't a member of this workspace.";
    case "23514":
      return "Some values aren't allowed. Check the dates and try again.";
    case "42501":
      return NOT_ALLOWED;
    default:
      return "Something went wrong while saving. Please try again.";
  }
}

const invalid = (error: z.ZodError): ActionResult<never> => ({
  ok: false,
  error: "Please fix the highlighted fields.",
  fieldErrors: z.flattenError(error).fieldErrors,
});

export async function createProject(values: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = projectFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const auth = await requireManager();
  if (!auth.ok) return auth;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    // workspace_id comes from the session, never from the browser.
    .insert({ ...toProjectColumns(parsed.data), workspace_id: auth.session.workspace.id })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };

  refresh();
  return { ok: true, data: { id: data.id } };
}

export async function updateProject(id: unknown, values: unknown): Promise<ActionResult> {
  const parsedId = projectId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That project doesn't exist." };
  const parsed = projectFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const auth = await requireManager();
  if (!auth.ok) return auth;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .update(toProjectColumns(parsed.data))
    .eq("id", parsedId.data)
    .eq("workspace_id", auth.session.workspace.id)
    .select("id");
  if (error) return { ok: false, error: dbErrorMessage(error) };
  // RLS hides rows instead of raising: zero rows means "not yours" or "gone".
  if (data.length === 0) return { ok: false, error: "That project no longer exists." };

  refresh();
  return { ok: true, data: undefined };
}

/** Archive (soft-remove: off the dashboard, kept with its history) or restore. */
export async function setProjectArchived(id: unknown, archived: boolean): Promise<ActionResult> {
  const parsedId = projectId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That project doesn't exist." };
  const auth = await requireManager();
  if (!auth.ok) return auth;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    // Restoring returns it to Active; the owner can adjust the status after.
    .update({ status: archived ? "archived" : "active" })
    .eq("id", parsedId.data)
    .eq("workspace_id", auth.session.workspace.id)
    .select("id");
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (data.length === 0) return { ok: false, error: "That project no longer exists." };

  refresh();
  return { ok: true, data: undefined };
}

/**
 * Permanently deletes a project AND its tasks and comments (PROJ-06: the
 * database cascades, so nothing is left half-deleted). The UI confirms first
 * and shows how many tasks go with it. Activity history is kept.
 */
export async function deleteProject(id: unknown): Promise<ActionResult> {
  const parsedId = projectId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That project doesn't exist." };
  const auth = await requireManager();
  if (!auth.ok) return auth;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", parsedId.data)
    .eq("workspace_id", auth.session.workspace.id)
    .select("id");
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (data.length === 0) return { ok: false, error: "That project no longer exists." };

  redirect("/projects");
}
