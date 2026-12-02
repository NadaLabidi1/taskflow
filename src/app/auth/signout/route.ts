import { NextResponse, type NextRequest } from "next/server";

import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";

// Clears a session that is cryptographically valid but no longer usable: the
// token still verifies, yet the account behind it was deleted. Server
// Components can't change cookies, so the data access layer redirects here.
//
// Regular sign-out uses the signOut Server Action (a POST). This GET route
// only ever ends the visitor's own session, so a link to it can at worst sign
// someone out, which is harmless.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  // "local": just drop this browser's cookies. The server-side session may
  // not exist any more, so there's nothing else to revoke.
  await supabase.auth.signOut({ scope: "local" });

  const url = request.nextUrl.clone();
  url.pathname = SIGN_IN_PATH;
  url.search = "";
  url.searchParams.set("error", "session");
  return NextResponse.redirect(url);
}
