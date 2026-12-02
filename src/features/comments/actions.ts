"use server";

import { refresh } from "next/cache";
import * as z from "zod";

import { commentSchema } from "@/features/comments/schemas";
import type { ActionResult } from "@/lib/action-result";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Task comments (PRD §9.11). RLS lets members comment only in their own
// workspace (COMMENT-03); the composite FK ties the comment to a task of that
// workspace. The "comment_added" activity is written by a database trigger.

export async function addComment(values: unknown): Promise<ActionResult> {
  const parsed = commentSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: "Please fix the comment.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { user, workspace } = await requireSession();

  const supabase = await createClient();
  const { error } = await supabase.from("task_comments").insert({
    task_id: parsed.data.taskId,
    content: parsed.data.content,
    // COMMENT-02: the author is the signed-in user, never a value from the form.
    user_id: user.id,
    workspace_id: workspace.id,
  });
  if (error) {
    return {
      ok: false,
      error: error.code === "23503" ? "That task no longer exists." : "Your comment couldn't be posted. Please try again.",
    };
  }

  refresh();
  return { ok: true, data: undefined };
}

/** Authors remove their own comments; owners and admins can remove any (RLS agrees). */
export async function deleteComment(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That comment no longer exists." };
  const { workspace } = await requireSession();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_comments")
    .delete()
    .eq("id", parsedId.data)
    .eq("workspace_id", workspace.id)
    .select("id");
  if (error) return { ok: false, error: "The comment couldn't be deleted. Please try again." };
  if (data.length === 0) return { ok: false, error: "You can only delete your own comments." };

  refresh();
  return { ok: true, data: undefined };
}
