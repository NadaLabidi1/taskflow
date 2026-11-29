import { sampleMembers, sampleWorkspace } from "@/lib/sample-data";
import type { Member, Workspace } from "@/types/domain";

// The signed-in person. Until accounts exist (M6) this is the demo workspace's
// owner, and `isSample` makes the UI say so. M6 replaces the body with the
// Supabase session; callers keep the same shape.

export const IS_SAMPLE_SESSION = true;

export type SessionUser = Member & {
  isSample: boolean;
  /** IANA timezone from the user's profile. Decides what "today" means for them. */
  timeZone: string;
};

export function getCurrentUser(): SessionUser {
  return { ...sampleMembers[0], isSample: IS_SAMPLE_SESSION, timeZone: "Europe/London" };
}

/** The workspace the user is working in. Multi-workspace switching comes later. */
export function getCurrentWorkspace(): Workspace {
  return sampleWorkspace;
}
