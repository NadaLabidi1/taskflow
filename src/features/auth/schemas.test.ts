import { describe, expect, it } from "vitest";

import {
  formValues,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  workspaceNameSchema,
} from "@/features/auth/schemas";

const validSignup = { fullName: "Sarah Chen", email: "sarah@example.com", password: "launch2026" };

describe("signupSchema (AUTH-01)", () => {
  it("accepts a valid signup and normalises the email", () => {
    const result = signupSchema.parse({ ...validSignup, email: "  Sarah@Example.COM " });
    expect(result.email).toBe("sarah@example.com");
    expect(result.fullName).toBe("Sarah Chen");
  });

  it.each([
    ["too short", "abc123"],
    ["no number", "longpassword"],
    ["no letter", "1234567890"],
  ])("rejects a weak password (%s)", (_label, password) => {
    expect(signupSchema.safeParse({ ...validSignup, password }).success).toBe(false);
  });

  it("rejects an invalid email", () => {
    expect(signupSchema.safeParse({ ...validSignup, email: "not-an-email" }).success).toBe(false);
  });

  it("rejects a blank name", () => {
    expect(signupSchema.safeParse({ ...validSignup, fullName: "   " }).success).toBe(false);
  });

  it("ignores a garbage time zone instead of failing signup", () => {
    const result = signupSchema.parse({ ...validSignup, timeZone: "x".repeat(200) });
    expect(result.timeZone).toBeUndefined();
  });
});

describe("loginSchema", () => {
  it("does not apply strength rules to existing passwords", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });

  it("requires a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("requires both entries to match", () => {
    const result = resetPasswordSchema.safeParse({ password: "newpass123", confirmPassword: "newpass124" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["confirmPassword"]);
  });
});

describe("workspaceNameSchema", () => {
  it("trims and requires a name", () => {
    expect(workspaceNameSchema.parse({ name: "  Pixel Studio  " }).name).toBe("Pixel Studio");
    expect(workspaceNameSchema.safeParse({ name: "   " }).success).toBe(false);
  });
});

describe("formValues", () => {
  it("reads strings and turns files or missing fields into empty strings", () => {
    const data = new FormData();
    data.set("email", "a@b.co");
    data.set("avatar", new Blob(["x"]));
    expect(formValues(data, ["email", "avatar", "missing"] as const)).toEqual({
      email: "a@b.co",
      avatar: "",
      missing: "",
    });
  });
});
