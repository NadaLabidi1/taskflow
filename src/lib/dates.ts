import type { CalendarDate, Timestamp } from "@/types/domain";

// Pure date helpers. None of them read the clock: callers pass `now` in, which
// keeps rendering deterministic and makes these trivial to unit-test.

/** Fallback when a user has no timezone yet. Each user's own timezone
 *  (profile setting) decides what "today" and "overdue" mean for them. */
export const DEFAULT_TIME_ZONE = "UTC";

const DAY_MS = 86_400_000;

/** The calendar date of an instant, as seen in a timezone. */
export function toCalendarDate(
  instant: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): CalendarDate {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant) as CalendarDate;
}

function toUtcMidnight(date: CalendarDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return new Date(toUtcMidnight(date) + days * DAY_MS)
    .toISOString()
    .slice(0, 10) as CalendarDate;
}

/** Whole days from `from` to `to` (positive if `to` is later). */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return Math.round((toUtcMidnight(to) - toUtcMidnight(from)) / DAY_MS);
}

/** Monday of the ISO week containing `date`. */
export function startOfWeek(date: CalendarDate): CalendarDate {
  const weekday = new Date(toUtcMidnight(date)).getUTCDay(); // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7));
}

/** "Dec 3" — formatted in UTC because a CalendarDate has no timezone. */
export function formatCalendarDate(date: CalendarDate): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(toUtcMidnight(date));
}

const relativeFormat = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

/** "Today", "Tomorrow", "In 5 days", "2 days ago". */
export function formatDayDistance(date: CalendarDate, today: CalendarDate): string {
  const text = relativeFormat.format(daysBetween(today, date), "day");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "5 min ago", "3 hours ago", "yesterday" — relative to `now`. */
export function formatTimeAgo(at: Timestamp, now: Date): string {
  const seconds = Math.round((new Date(at).getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "just now";
  if (abs < 3600) return relativeFormat.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relativeFormat.format(Math.round(seconds / 3600), "hour");
  return relativeFormat.format(Math.round(seconds / 86_400), "day");
}

/** "Good morning" / "Good afternoon" / "Good evening" for the hour in a time zone. */
export function greetingFor(now: Date, timeZone: string = DEFAULT_TIME_ZONE): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(now),
  );
  if (hour < 5 || hour >= 18) return "Good evening";
  if (hour < 12) return "Good morning";
  return "Good afternoon";
}

/** "Wednesday, December 2" for a calendar date. */
export function formatLongDate(date: CalendarDate): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(toUtcMidnight(date));
}
