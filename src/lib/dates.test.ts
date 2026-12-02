import { describe, expect, it } from "vitest";

import { addDays, daysBetween, formatLongDate, greetingFor, startOfWeek, toCalendarDate } from "@/lib/dates";

describe("toCalendarDate", () => {
  // 23:30 UTC on Mar 10 is already Mar 11 in Paris and still Mar 10 in New York.
  const lateEvening = new Date("2026-03-10T23:30:00.000Z");

  it("defaults to UTC", () => {
    expect(toCalendarDate(lateEvening)).toBe("2026-03-10");
  });

  it("uses the given timezone, so 'today' is the user's today", () => {
    expect(toCalendarDate(lateEvening, "Europe/Paris")).toBe("2026-03-11");
    expect(toCalendarDate(lateEvening, "America/New_York")).toBe("2026-03-10");
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2025-12-31", 1)).toBe("2026-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("is unaffected by daylight-saving changes", () => {
    // Europe and the US change clocks in late March; calendar maths must not.
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
  });
});

describe("daysBetween", () => {
  it("is positive when the second date is later", () => {
    expect(daysBetween("2026-03-10", "2026-03-17")).toBe(7);
    expect(daysBetween("2026-03-17", "2026-03-10")).toBe(-7);
    expect(daysBetween("2026-03-10", "2026-03-10")).toBe(0);
  });
});

describe("startOfWeek", () => {
  it("returns the Monday of the week", () => {
    expect(startOfWeek("2026-03-11")).toBe("2026-03-09"); // Wednesday
    expect(startOfWeek("2026-03-09")).toBe("2026-03-09"); // Monday itself
    expect(startOfWeek("2026-03-15")).toBe("2026-03-09"); // Sunday belongs to the week before
  });
});

describe("greetingFor", () => {
  it("uses the hour in the person's time zone", () => {
    const utcMorning = new Date("2026-03-10T08:00:00.000Z");
    expect(greetingFor(utcMorning, "UTC")).toBe("Good morning"); // 08:00
    expect(greetingFor(utcMorning, "Asia/Tokyo")).toBe("Good afternoon"); // 17:00
    expect(greetingFor(utcMorning, "America/New_York")).toBe("Good evening"); // 04:00, still night
    expect(greetingFor(new Date("2026-03-10T19:30:00.000Z"), "UTC")).toBe("Good evening");
  });
});

describe("formatLongDate", () => {
  it("names the weekday, with no time-zone shift", () => {
    expect(formatLongDate("2026-12-02")).toBe("Wednesday, December 2");
  });
});
