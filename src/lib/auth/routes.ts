// Which URLs need a signed-in user, and where to send people. Pure functions,
// shared by proxy.ts and the auth actions, and unit-tested.

/** Pages for signed-OUT visitors. Signed-in users are sent to the app instead. */
export const GUEST_ONLY_PATHS = ["/login", "/signup", "/forgot-password"] as const;

/** Reachable by anyone: email-link landing route and static assets. */
const PUBLIC_PREFIXES = ["/auth/"] as const;

export const DEFAULT_SIGNED_IN_PATH = "/dashboard";
export const SIGN_IN_PATH = "/login";

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function isPublicPath(pathname: string): boolean {
  return isGuestOnlyPath(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

/**
 * Accepts a "return to" path from a URL only if it points inside this app.
 * Without this check, /login?next=https://evil.example would turn the login
 * page into an open redirect, a classic phishing aid.
 */
export function safeNextPath(value: unknown, fallback: string = DEFAULT_SIGNED_IN_PATH): string {
  if (typeof value !== "string") return fallback;
  // Must be a path on this site: starts with one "/", not "//" (protocol-
  // relative URL) or "/\" (some browsers treat it like "//").
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
