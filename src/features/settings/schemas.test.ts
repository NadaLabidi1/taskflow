import { describe, expect, it } from "vitest";

import { isValidTimeZone, profileSchema } from "@/features/settings/schemas";

const valid = { fullName: "Sarah Chen", jobTitle: "Project Manager", timeZone: "Europe/London" };

describe("profileSchema (SET-03)", () => {
  it("accepts a normal profile and trims the name", () => {
    expect(profileSchema.parse({ ...valid, fullName: "  Sarah Chen " }).fullName).toBe("Sarah Chen");
  });

  it("allows an empty job title (stored as no title)", () => {
    expect(profileSchema.safeParse({ ...valid, jobTitle: "" }).success).toBe(true);
  });

  it("rejects a blank name and an unknown time zone", () => {
    expect(profileSchema.safeParse({ ...valid, fullName: " " }).success).toBe(false);
    expect(profileSchema.safeParse({ ...valid, timeZone: "Mars/Olympus_Mons" }).success).toBe(false);
  });
});

describe("isValidTimeZone", () => {
  it("knows IANA zones, including the Etc/ ones browsers report", () => {
    expect(isValidTimeZone("America/New_York")).toBe(true);
    expect(isValidTimeZone("Etc/GMT-1")).toBe(true);
    expect(isValidTimeZone("Not/AZone")).toBe(false);
  });
});
