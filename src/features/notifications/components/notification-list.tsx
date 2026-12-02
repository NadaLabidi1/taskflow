"use client";

import { AlarmClock, ArrowRightLeft, CalendarClock, CheckCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { markAllNotificationsRead, markNotificationRead } from "@/features/notifications/actions";
import { notificationHref } from "@/features/workspace/mappers";
import { formatTimeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Notification, NotificationType } from "@/types/domain";

const ICONS: Record<NotificationType, typeof UserPlus> = {
  task_assigned: UserPlus,
  task_due_soon: CalendarClock,
  task_overdue: AlarmClock,
  task_status_changed: ArrowRightLeft,
};

/**
 * The notification list (PRD §9.13). Unread items stand out by weight, a
 * dot AND the words "Unread" for screen readers, never by colour alone
 * (NOTIF-03). Each opens through /notifications/[id]/open, which marks it read.
 */
export function NotificationList({ notifications, now }: { notifications: Notification[]; now: Date }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const unread = notifications.filter((n) => n.readAt === null).length;

  const run = (action: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {unread === 0 ? "You're all caught up." : `${unread} unread`}
        </p>
        {unread > 0 && (
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(markAllNotificationsRead)}>
            <CheckCheck aria-hidden />
            Mark all as read
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="divide-y rounded-xl bg-card ring-1 ring-border">
        {notifications.map((n) => {
          const Icon = ICONS[n.type];
          const isUnread = n.readAt === null;
          return (
            <li key={n.id} className={cn("relative flex gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40", isUnread && "bg-primary/[0.04]")}>
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full",
                  isUnread ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", isUnread ? "font-semibold" : "font-medium text-muted-foreground")}>
                  {/* Stretched link over the row; opening marks it read. */}
                  <Link
                    href={`/notifications/${n.id}/open`}
                    prefetch={false}
                    onClick={(event) => {
                      // With JavaScript: mark read through a Server Action, whose
                      // refresh() also updates the sidebar badge (layouts are
                      // kept across navigations, so a plain redirect left it
                      // stale), then go. Without: the route does both.
                      const target = notificationHref(n);
                      if (!target || event.metaKey || event.ctrlKey || event.shiftKey) return;
                      event.preventDefault();
                      startTransition(async () => {
                        if (isUnread) await markNotificationRead(n.id);
                        router.push(target);
                      });
                    }}
                    className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
                  >
                    {isUnread && <span className="sr-only">Unread: </span>}
                    {n.title}
                  </Link>
                </p>
                <p className="truncate text-sm text-muted-foreground">{n.message}</p>
                <time dateTime={n.createdAt} className="text-xs text-muted-foreground">
                  {formatTimeAgo(n.createdAt, now)}
                </time>
              </div>
              {isUnread && (
                <div className="relative z-10 flex shrink-0 items-start gap-2">
                  <span aria-hidden className="mt-2 size-2 rounded-full bg-primary" />
                  <Button
                    variant="ghost"
                    size="xs"
                    disabled={pending}
                    onClick={() => run(() => markNotificationRead(n.id))}
                    aria-label={`Mark “${n.title}” as read`}
                  >
                    Mark read
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
