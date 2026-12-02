"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

import {
  forgotPasswordSchema,
  formValues,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  workspaceNameSchema,
  type FormState,
} from "@/features/auth/schemas";
import { SIGN_IN_PATH, safeNextPath } from "@/lib/auth/routes";
import { getMembership, requireAuthUser } from "@/lib/auth/session";
import { siteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Server Actions are public HTTP endpoints: anyone can call them with any
// payload, not just through our forms. So each one validates its input with
// Zod and re-checks the session itself.

/** Turns Supabase Auth errors into messages a person can act on (AUTH-03). */
function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match an account.";
    case "email_not_confirmed":
      return "Confirm your email first: check your inbox for the link we sent.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead.";
    case "weak_password":
      return "That password is too easy to guess. Try a longer one.";
    case "same_password":
      return "Choose a password different from your current one.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a minute and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

const invalid = (error: z.ZodError, values?: Record<string, string>): FormState => ({
  fieldErrors: z.flattenError(error).fieldErrors,
  values,
});

// ── Login ────────────────────────────────────────────────────────────────────
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formValues(formData, ["email", "password", "next"] as const);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, { email: raw.email });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authErrorMessage(error), values: { email: raw.email } };

  revalidatePath("/", "layout");
  redirect(safeNextPath(raw.next));
}

// ── Sign up ──────────────────────────────────────────────────────────────────
export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formValues(formData, ["fullName", "email", "password", "timeZone", "next"] as const);
  // Where to go after signing up: an invitation link, or onboarding by default.
  const next = safeNextPath(raw.next, "/onboarding");
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, { fullName: raw.fullName, email: raw.email });

  const { fullName, email, password, timeZone } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Profile display fields, copied into public.profiles by a database trigger.
      data: { full_name: fullName, time_zone: timeZone },
      // Where the confirmation email's link lands (when confirmation is on).
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: authErrorMessage(error), values: { fullName, email } };

  // Email confirmation off (local dev): signed in already, go set up a workspace.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(next);
  }
  // Confirmation on: no session until they click the link.
  return { success: `We sent a confirmation link to ${email}. Open it to finish creating your account.` };
}

// ── Sign out ─────────────────────────────────────────────────────────────────
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect(SIGN_IN_PATH);
}

// ── Forgot password ──────────────────────────────────────────────────────────
export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formValues(formData, ["email"] as const);
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password`,
  });
  // Rate limits are worth telling; anything else is not, because the answer
  // must not reveal whether an account exists for that email.
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { error: authErrorMessage(error), values: raw };
  }
  return {
    success: `If an account exists for ${parsed.data.email}, a reset link is on its way. It expires in one hour.`,
  };
}

// ── Reset password (after following the email link) ──────────────────────────
export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formValues(formData, ["password", "confirmPassword"] as const);
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);

  // The email link signed them in with a short-lived recovery session.
  await requireAuthUser();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authErrorMessage(error) };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ── Onboarding: create the first workspace ───────────────────────────────────
export async function createWorkspace(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formValues(formData, ["name"] as const);
  const parsed = workspaceNameSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  const user = await requireAuthUser();
  // Double-submit or a second tab: don't create a second workspace (MVP is
  // one workspace per person).
  if (await getMembership(user.id)) redirect("/dashboard");

  const supabase = await createClient();
  // One database function creates the workspace AND makes the caller its
  // owner, atomically (see supabase/migrations/*_triggers_and_rpc.sql).
  const { error } = await supabase.rpc("create_workspace", { workspace_name: parsed.data.name });
  if (error) return { error: "We couldn't create your workspace. Please try again.", values: raw };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
