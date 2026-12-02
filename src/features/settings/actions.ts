"use server";

import { refresh } from "next/cache";
import * as z from "zod";

import { resetPasswordSchema, workspaceNameSchema } from "@/features/auth/schemas";
import { profileSchema } from "@/features/settings/schemas";
import type { ActionResult } from "@/lib/action-result";
import { requireAuthUser, requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Settings (PRD §9.14). SET-01/02: the database decides what may change:
// column grants limit profiles to name, title, avatar and time zone, RLS limits
// it to your own row, and only owners/admins can rename the workspace.

const invalid = (error: z.ZodError): ActionResult<never> => ({
  ok: false,
  error: "Please fix the highlighted fields.",
  fieldErrors: z.flattenError(error).fieldErrors,
});

export async function updateProfile(values: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const user = await requireAuthUser();

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      job_title: parsed.data.jobTitle || null,
      time_zone: parsed.data.timeZone,
    })
    .eq("id", user.id);
  if (error) return { ok: false, error: "Your profile couldn't be saved. Please try again." };

  refresh(); // the sidebar, avatars and "today" all depend on it
  return { ok: true, data: undefined };
}

export async function renameWorkspace(values: unknown): Promise<ActionResult> {
  const parsed = workspaceNameSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { user, workspace } = await requireSession();
  if (user.role === "member") return { ok: false, error: "Only owners and admins can rename the workspace." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .update({ name: parsed.data.name })
    .eq("id", workspace.id)
    .select("id");
  if (error || data.length === 0) return { ok: false, error: "The workspace couldn't be renamed. Please try again." };

  refresh();
  return { ok: true, data: undefined };
}

/** Change password while signed in (the forgot-password flow is for signed-out users). */
export async function changePassword(values: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const user = await requireAuthUser();
  if (user.isGuest) return { ok: false, error: "Guest sessions don't have a password. Create an account instead." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      ok: false,
      error:
        error.code === "same_password"
          ? "Choose a password different from your current one."
          : error.code === "weak_password"
            ? "That password is too easy to guess. Try a longer one."
            : "Your password couldn't be changed. Please try again.",
    };
  }
  return { ok: true, data: undefined };
}
