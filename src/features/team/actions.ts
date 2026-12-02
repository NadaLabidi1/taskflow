"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import { ASSIGNABLE_ROLES, inviteSchema } from "@/features/team/schemas";
import type { ActionResult } from "@/lib/action-result";
import { getMemberships, requireAuthUser, requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// Team management (PRD §9.10). The database has the final word on every rule:
// RLS (only owners/admins manage members and invitations) and the membership
// guard trigger (nobody changes their own role; the owner can't be demoted or
// removed). The checks here just turn refusals into clear messages.

const NOT_ALLOWED = "Only workspace owners and admins can manage the team.";
const userId = z.uuid();

async function requireManager() {
  const session = await requireSession();
  return session.user.role === "member" ? null : session;
}

export async function inviteMember(values: unknown): Promise<ActionResult<{ path: string }>> {
  const parsed = inviteSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const session = await requireManager();
  if (!session) return { ok: false, error: NOT_ALLOWED };
  // The database refuses it too (a restrictive policy); this gives a clear message.
  if (session.workspace.isDemo) return { ok: false, error: "Invitations are turned off in the demo." };

  const supabase = await createClient();
  // Already in the team? (Profiles of teammates are visible to members.)
  const { data: existing } = await supabase
    .from("workspace_members")
    .select("user_id, profile:profiles!inner (email)")
    .eq("workspace_id", session.workspace.id)
    .eq("profile.email", parsed.data.email)
    .maybeSingle();
  if (existing) return { ok: false, error: "This person is already a member of the workspace." };

  const { data, error } = await supabase
    .from("workspace_invitations")
    .insert({
      workspace_id: session.workspace.id,
      email: parsed.data.email,
      role: parsed.data.role,
      invited_by: session.user.id,
    })
    .select("token")
    .single();
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23505"
          ? "There's already an open invitation for this email. Copy its link below, or revoke it first."
          : "The invitation couldn't be created. Please try again.",
    };
  }

  refresh();
  return { ok: true, data: { path: `/invite/${data.token}` } };
}

export async function revokeInvitation(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That invitation no longer exists." };
  const session = await requireManager();
  if (!session) return { ok: false, error: NOT_ALLOWED };

  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_invitations")
    .delete()
    .eq("id", parsedId.data)
    .eq("workspace_id", session.workspace.id);
  if (error) return { ok: false, error: "The invitation couldn't be revoked. Please try again." };

  refresh();
  return { ok: true, data: undefined };
}

export async function changeMemberRole(memberId: unknown, role: unknown): Promise<ActionResult> {
  const parsedId = userId.safeParse(memberId);
  const parsedRole = z.enum(ASSIGNABLE_ROLES).safeParse(role);
  if (!parsedId.success || !parsedRole.success) return { ok: false, error: "That change isn't valid." };
  const session = await requireManager();
  if (!session) return { ok: false, error: NOT_ALLOWED };
  if (parsedId.data === session.user.id) return { ok: false, error: "You can't change your own role." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .update({ role: parsedRole.data })
    .eq("workspace_id", session.workspace.id)
    .eq("user_id", parsedId.data)
    .select("user_id");
  if (error) {
    // The guard trigger refuses touching the owner.
    return { ok: false, error: error.code === "42501" ? "The owner's role can't be changed." : "The role couldn't be changed." };
  }
  if (data.length === 0) return { ok: false, error: "That person is no longer in the workspace." };

  refresh();
  return { ok: true, data: undefined };
}

/** Removes someone from the workspace. Their tasks stay, unassigned (database rule). */
export async function removeMember(memberId: unknown): Promise<ActionResult> {
  const parsedId = userId.safeParse(memberId);
  if (!parsedId.success) return { ok: false, error: "That person is no longer in the workspace." };
  const session = await requireManager();
  if (!session) return { ok: false, error: NOT_ALLOWED };
  if (parsedId.data === session.user.id) return { ok: false, error: "You can't remove yourself here." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", session.workspace.id)
    .eq("user_id", parsedId.data)
    .select("user_id");
  if (error) {
    return { ok: false, error: error.code === "42501" ? "The workspace owner can't be removed." : "That person couldn't be removed." };
  }
  if (data.length === 0) return { ok: false, error: "That person is no longer in the workspace." };

  refresh();
  return { ok: true, data: undefined };
}

/** Joins the workspace behind an invitation link (the database checks the email). */
export async function acceptInvitation(token: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(token);
  if (!parsed.success) return { ok: false, error: "This invitation link isn't valid." };
  await requireAuthUser();

  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { invite_token: parsed.data });
  // The function's own messages are written for people ("…has expired").
  if (error) return { ok: false, error: error.message };

  redirect("/dashboard");
}

/** Switches the workspace the app shows, if the user belongs to it. */
export async function switchWorkspace(workspaceId: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(workspaceId);
  if (!parsed.success) return { ok: false, error: "That workspace doesn't exist." };
  const user = await requireAuthUser();
  const memberships = await getMemberships(user.id);
  if (!memberships.some((m) => m.workspace.id === parsed.data)) {
    return { ok: false, error: "You're not a member of that workspace." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ current_workspace_id: parsed.data }).eq("id", user.id);
  if (error) return { ok: false, error: "Couldn't switch workspace. Please try again." };

  redirect("/dashboard");
}
