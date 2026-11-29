import { describe, expect, it } from "vitest";

import { isGuestOnlyPath, isPublicPath, safeNextPath } from "@/lib/auth/routes";

describe("safeNextPath (open-redirect guard)", () => {
  it("keeps paths inside the app, with their query", () => {
    expect(safeNextPath("/projects")).toBe("/projects");
    expect(safeNextPath("/my-tasks?view=overdue")).toBe("/my-tasks?view=overdue");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "projects",
    "",
  ])("rejects %j and falls back to the dashboard", (value) => {
    expect(safeNextPath(value)).toBe("/dashboard");
  });

  it("falls back for missing or non-string values", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath(undefined)).toBe("/dashboard");
    expect(safeNextPath(["/a", "/b"])).toBe("/dashboard");
  });

  it("uses the fallback you give it", () => {
    expect(safeNextPath("//evil.example", "/onboarding")).toBe("/onboarding");
  });
});

describe("route access (AUTH-05)", () => {
  it.each(["/login", "/signup", "/forgot-password"])("%s is for signed-out visitors", (path) => {
    expect(isGuestOnlyPath(path)).toBe(true);
    expect(isPublicPath(path)).toBe(true);
  });

  it("lets email links land without a session", () => {
    expect(isPublicPath("/auth/confirm")).toBe(true);
  });

  it.each(["/", "/dashboard", "/projects", "/settings", "/onboarding", "/reset-password", "/login-help"])(
    "%s requires a signed-in user",
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});
