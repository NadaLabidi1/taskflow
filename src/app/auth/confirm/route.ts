import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { SIGN_IN_PATH, safeNextPath } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";

// Landing route for links in auth emails (confirm signup, reset password).
// It turns the one-time token in the link into a session cookie, then sends
// the person on to `next`. Supports both link styles Supabase can send:
//   ?code=…                   PKCE flow (default templates with @supabase/ssr)
//   ?token_hash=…&type=…      custom email templates
const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  // Build the destination from scratch so the one-time token never lingers
  // in the URL, browser history or analytics.
  const destination = request.nextUrl.clone();
  destination.search = "";
  if (ok) {
    destination.pathname = next;
  } else {
    destination.pathname = SIGN_IN_PATH;
    destination.searchParams.set("error", "link");
  }
  return NextResponse.redirect(destination);
}
