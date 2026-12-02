import "server-only";

import { cache } from "react";

import { NOTIFICATION_COLUMNS, toNotification } from "@/features/workspace/mappers";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Notification } from "@/types/domain";

// NOTIF-01: RLS only ever returns the signed-in user's notifications. The
// workspace filter keeps another workspace's (if they belong to several) out.

const NOTIFICATION_LIMIT = 50;

export async function getNotifications(): Promise<{ notifications: Notification[]; now: Date }> {
  const { workspace } = await requireSession();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(NOTIFICATION_COLUMNS)
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false })
    .limit(NOTIFICATION_LIMIT);
  if (error) throw new Error(`Could not load notifications: ${error.message}`);
  return { notifications: data.map(toNotification), now: new Date() };
}

/** For the sidebar badge. A count-only query: no rows are transferred. */
export const getUnreadCount = cache(async (): Promise<number> => {
  const { workspace } = await requireSession();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id)
    .is("read_at", null);
  // A badge is never worth breaking the whole app shell over.
  return error ? 0 : (count ?? 0);
});
