import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import type { Member, Workspace } from "@/types/domain";

// The data access layer for identity: the ONE place that decides who is
// signed in and which workspace they work in. Pages and server actions call
// these functions instead of reading cookies themselves.
//
// Every function verifies the session on the server (getClaims() checks the
// token's signature) and redirects when it's missing, so a page can't forget
// to check. React's cache() dedupes the work within one request.

/** The signed-in person, before we know anything about their workspace. */
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  jobTitle: string | null;
  avatarUrl: string | null;
  initials: string;
  /** IANA timezone from the profile. Decides what "today" means for them. */
  timeZone: string;
};

/** The signed-in person as a member of their current workspace. */
export type SessionUser = Member & { timeZone: string };

export type SessionContext = { user: SessionUser; workspace: Workspace };

export function initialsOf(name: string, email: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words.at(-1)![0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

/** The verified user id, or null when signed out. Does not redirect. */
export const getUserId = cache(async (): Promise<string | null> => {
  // Identity is per request, never part of a prerendered shell. Saying so
  // explicitly also stops Next.js from flagging the clock reads supabase-js
  // makes while checking token expiry (Cache Components prerendering).
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

/** The signed-in user's profile. Redirects to /login when signed out. */
export const requireAuthUser = cache(async (): Promise<AuthUser> => {
  const userId = await getUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, job_title, avatar_url, time_zone")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);

  const name = profile.full_name || profile.email;
  return {
    id: profile.id,
    email: profile.email,
    name,
    jobTitle: profile.job_title,
    avatarUrl: profile.avatar_url,
    initials: initialsOf(profile.full_name, profile.email),
    timeZone: profile.time_zone,
  };
});

/**
 * The workspace the user works in, or null if they haven't created or joined
 * one yet. With several memberships (allowed by the schema, not yet by the
 * UI) the earliest joined is used until a workspace switcher exists.
 */
export const getMembership = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspace:workspaces (id, name)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not load your workspace: ${error.message}`);
  return data;
});

/**
 * The signed-in user and their workspace. Redirects to /login when signed
 * out, and to /onboarding when they don't have a workspace yet (WORK-01).
 */
export const requireSession = cache(async (): Promise<SessionContext> => {
  const authUser = await requireAuthUser();
  const membership = await getMembership(authUser.id);
  if (!membership?.workspace) redirect("/onboarding");

  return {
    user: {
      id: authUser.id,
      name: authUser.name,
      email: authUser.email,
      jobTitle: authUser.jobTitle,
      role: membership.role,
      avatarUrl: authUser.avatarUrl,
      initials: authUser.initials,
      timeZone: authUser.timeZone,
    },
    workspace: { id: membership.workspace.id, name: membership.workspace.name },
  };
});
