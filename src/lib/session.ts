import { sampleMembers } from "@/lib/sample-data";
import type { Member } from "@/types/domain";

// The signed-in person. Until accounts exist (Phase 6) this is a sample team
// member, and IS_SAMPLE_SESSION makes the UI say so. Phase 6 replaces this with
// the Supabase session — callers keep the same shape.

export const IS_SAMPLE_SESSION = true;

export type SessionUser = Member & { isSample: boolean };

export function getCurrentUser(): SessionUser {
  return { ...sampleMembers[0], isSample: IS_SAMPLE_SESSION };
}
