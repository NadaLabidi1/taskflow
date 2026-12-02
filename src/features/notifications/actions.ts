"use server";

import { refresh } from "next/cache";
import * as z from "zod";

import type { ActionResult } from "@/lib/action-result";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

// NOTIF-02. Clients may only change read_at (column grant), and only on their
// own notifications (RLS), so these can't touch anyone else's.

export async function markNotificationRead(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That notification no longer exists." };
  await requireSession();

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", parsedId.data)
    .is("read_at", null);
  if (error) return { ok: false, error: "Couldn't update the notification. Please try again." };

  refresh();
  return { ok: true, data: undefined };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const { workspace } = await requireSession();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("workspace_id", workspace.id)
    .is("read_at", null);
  if (error) return { ok: false, error: "Couldn't update your notifications. Please try again." };

  refresh();
  return { ok: true, data: undefined };
}
