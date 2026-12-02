import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { getNotifications } from "@/features/notifications/queries";

export const metadata: Metadata = { title: "Notifications" };

async function NotificationsContent() {
  const { notifications, now } = await getNotifications();

  if (notifications.length === 0) {
    return (
      <Empty className="min-h-72 border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Bell aria-hidden />
          </EmptyMedia>
          <EmptyTitle>No notifications yet</EmptyTitle>
          <EmptyDescription>
            You&apos;ll be notified here when a task is assigned to you, a deadline is close or has passed, or
            someone changes the status of a task you work on.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return <NotificationList notifications={notifications} now={now} />;
}

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Assignments, deadlines and status changes on your tasks." />
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <NotificationsContent />
      </Suspense>
    </>
  );
}
