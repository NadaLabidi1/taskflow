import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_SIGNED_IN_PATH, SIGN_IN_PATH, isGuestOnlyPath, isPublicPath } from "@/lib/auth/routes";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";
import type { Database } from "@/types/database.types";

/**
 * Runs before every page request (see src/proxy.ts). Two jobs:
 *
 * 1. Keep the session alive: Supabase access tokens are short-lived. Calling
 *    getClaims() refreshes an expiring token and writes the new cookies onto
 *    both the request (so this render sees them) and the response (so the
 *    browser keeps them).
 * 2. Optimistic redirects for UX: signed-out visitors go to /login, signed-in
 *    users skip the login page.
 *
 * This is NOT the security boundary. Pages re-check the user through the data
 * access layer (lib/auth/session.ts), and the database enforces RLS. A request
 * that slipped past this file still couldn't read anything.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Cache-control headers that stop a CDN caching a response carrying a session.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Nothing may run between creating the client and this call (Supabase's
  // guidance): it's what refreshes the session. getClaims() verifies the
  // token's signature; it never trusts the cookie blindly like getSession().
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    for (const [key, value] of Object.entries(params ?? {})) url.searchParams.set(key, value);
    const redirect = NextResponse.redirect(url);
    // Carry over any refreshed session cookies.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!signedIn && !isPublicPath(pathname)) {
    return redirectTo(SIGN_IN_PATH, pathname === "/" ? undefined : { next: pathname + search });
  }
  if (signedIn && isGuestOnlyPath(pathname)) {
    return redirectTo(DEFAULT_SIGNED_IN_PATH);
  }

  return response;
}
