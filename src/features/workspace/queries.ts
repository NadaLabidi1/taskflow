import { connection } from "next/server";
import { cache } from "react";

import { toCalendarDate } from "@/lib/dates";
import { createSampleData, type SampleData } from "@/lib/sample-data";
import { getCurrentUser } from "@/lib/session";
import type { CalendarDate } from "@/types/domain";

/** True while every page runs on sample data. Drives the "Sample data" badge. */
export const IS_SAMPLE_DATA = true;

export type WorkspaceData = SampleData & {
  now: Date;
  /** `now` as a calendar date in the current user's timezone. */
  today: CalendarDate;
  timeZone: string;
};

// The one place every feature reads workspace data from. React's cache()
// dedupes it per request: several components can call it, the work runs once.
// M7 swaps the body for Supabase queries scoped to the user's workspace.
export const getWorkspaceData = cache(async (): Promise<WorkspaceData> => {
  // Depends on today's date (and later on the user): render per request.
  await connection();
  const now = new Date();
  const { timeZone } = getCurrentUser();
  const today = toCalendarDate(now, timeZone);
  return { now, today, timeZone, ...createSampleData(now, today) };
});
