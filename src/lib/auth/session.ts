import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { initialsOf } from "@/lib/auth/initials";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import type { Member, Workspace, WorkspaceRole } from "@/types/domain";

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
  /** A guest session ("Try the demo"): no email or password, gone after 24 hours. */
  isGuest: boolean;
};

/** The signed-in person as a member of their current workspace. */
export type SessionUser = Member & { timeZone: string; isGuest: boolean };

export type SessionContext = { user: SessionUser; workspace: Workspace };

/** The verified token's claims, or null when signed out. Does not redirect. */
const getClaims = cache(async () => {
  // Identity is per request, never part of a prerendered shell. Saying so
  // explicitly also stops Next.js from flagging the clock reads supabase-js
  // makes while checking token expiry (Cache Components prerendering).
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
});

/** The verified user id, or null when signed out. Does not redirect. */
export const getUserId = cache(async (): Promise<string | null> => (await getClaims())?.sub ?? null);

/** Whether this is a guest session (anonymous sign-in), from the verified token. */
export const isGuestSession = cache(async (): Promise<boolean> => (await getClaims())?.is_anonymous === true);

export type MembershipSummary = { role: WorkspaceRole; workspace: Workspace };

type Identity = {
  user: Omit<AuthUser, "isGuest">;
  currentWorkspaceId: string | null;
  memberships: MembershipSummary[];
};

/**
 * Everything about "who is this and where do they work", in ONE round trip:
 * the profile, its saved workspace choice and every membership, embedded by
 * PostgREST. Every page needs all three before it can load anything else, so
 * three sequential queries here meant three network hops on every request.
 * Returns null for a valid token whose account no longer exists.
 */
const loadIdentity = cache(async (userId: string): Promise<Identity | null> => {
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, job_title, avatar_url, time_zone, current_workspace_id, memberships:workspace_members (role, joined_at, workspace:workspaces (id, name, is_demo))",
    )
    .eq("id", userId)
    .order("joined_at", { referencedTable: "memberships", ascending: true })
    .maybeSingle();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  if (!profile) return null;

  return {
    user: {
      id: profile.id,
      email: profile.email,
      name: profile.full_name || profile.email,
      jobTitle: profile.job_title,
      avatarUrl: profile.avatar_url,
      initials: initialsOf(profile.full_name, profile.email),
      timeZone: profile.time_zone,
    },
    currentWorkspaceId: profile.current_workspace_id,
    memberships: profile.memberships.flatMap(({ role, workspace }) =>
      workspace ? [{ role, workspace: { id: workspace.id, name: workspace.name, isDemo: workspace.is_demo } }] : [],
    ),
  };
});

/** The signed-in user's profile. Redirects to /login when signed out. */
export const requireAuthUser = cache(async (): Promise<AuthUser> => {
  const userId = await getUserId();
  if (!userId) redirect(SIGN_IN_PATH);
  const identity = await loadIdentity(userId);
  // A valid token for an account that no longer exists (deleting a user
  // doesn't revoke tokens already issued). Treat it as signed out.
  if (!identity) redirect("/auth/signout");
  return { ...identity.user, isGuest: await isGuestSession() };
});

/** Every workspace the user belongs to, oldest membership first. */
export const getMemberships = cache(async (userId: string): Promise<MembershipSummary[]> => {
  return (await loadIdentity(userId))?.memberships ?? [];
});

/**
 * The workspace the user works in, or null if they haven't created or joined
 * one yet. Their saved choice (profiles.current_workspace_id) wins, but only
 * if they're still a member there: the preference never grants access.
 * Otherwise the earliest membership is used.
 */
export const getMembership = cache(async (userId: string): Promise<MembershipSummary | null> => {
  const identity = await loadIdentity(userId);
  if (!identity || identity.memberships.length === 0) return null;
  return identity.memberships.find((m) => m.workspace.id === identity.currentWorkspaceId) ?? identity.memberships[0];
});

/**
 * The signed-in user and their workspace. Redirects to /login when signed
 * out, and to /onboarding when they don't have a workspace yet (WORK-01; a
 * guest whose demo is gone gets the option to start a new one there).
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
      isGuest: authUser.isGuest,
    },
    workspace: membership.workspace,
  };
});
