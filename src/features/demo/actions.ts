"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isValidTimeZone } from "@/features/settings/schemas";
import { createClient } from "@/lib/supabase/server";

// "Try the demo" (M13, PRD §20). A visitor gets a guest session (Supabase
// anonymous sign-in: no email, no password) and their own copy of Pixel
// Studio, made by the start_demo() database function. Copies are deleted
// after 24 hours by a pg_cron job.

export type DemoState = { error: string } | null;

/** Starts (or resumes) the visitor's demo, then opens the dashboard. */
export async function startDemo(_prev: DemoState, formData: FormData): Promise<DemoState> {
  const requested = formData.get("timeZone");
  const timeZone = typeof requested === "string" && isValidTimeZone(requested) ? requested : "UTC";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  // Signed in with a real account: the demo isn't for them, their work is.
  if (claims && claims.is_anonymous !== true) redirect("/dashboard");

  if (!claims) {
    const { error } = await supabase.auth.signInAnonymously({
      // The guest plays the agency director. The time zone decides what
      // "today", "overdue" and "due this week" mean for them.
      options: { data: { full_name: "Alex Morgan", time_zone: timeZone } },
    });
    if (error) {
      return {
        error:
          error.code === "over_request_rate_limit"
            ? "Too many demos were started from your network. Please try again in an hour."
            : "The demo isn't available right now. Please try again later.",
      };
    }
  }

  // Idempotent: a guest who already has a demo gets the same one back.
  const { error } = await supabase.rpc("start_demo");
  if (error) return { error: "We couldn't prepare your demo. Please try again." };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Leaves the guest session for the sign-up page. The demo copy isn't moved
 * into the new account (it belongs to throwaway teammates); it's deleted with
 * the other expired demos.
 */
export async function leaveDemoToSignUp(): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.is_anonymous === true) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/signup");
}
