import { NextResponse, type NextRequest } from "next/server";
import * as z from "zod";

import { NOTIFICATION_COLUMNS, notificationHref, toNotification } from "@/features/workspace/mappers";
import { createClient } from "@/lib/supabase/server";

// Opening a notification: mark it read (NOTIF-02), then go to what it's about
// (NOTIF-04). A route rather than client code, so the link works without
// JavaScript and the read-then-navigate order can't race. It only ever
// touches the caller's own notification (RLS), so a GET is harmless.
export async function GET(request: NextRequest, { params }: RouteContext<"/notifications/[notificationId]/open">) {
  const { notificationId } = await params;
  const fallback = new URL("/notifications", request.url);
  if (!z.uuid().safeParse(notificationId).success) return NextResponse.redirect(fallback);

  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .select(NOTIFICATION_COLUMNS)
    .maybeSingle();
  // Already read: the update matched nothing to change? It still returns the
  // row (read_at is simply refreshed). Not found / not yours: back to the list.
  const href = data ? notificationHref(toNotification(data)) : null;
  return NextResponse.redirect(new URL(href ?? "/notifications", request.url));
}
