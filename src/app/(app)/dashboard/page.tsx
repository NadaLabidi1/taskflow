import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { UpcomingFeature } from "@/components/upcoming-feature";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="An overview of your workspace's projects and progress." />
      <UpcomingFeature
        icon={LayoutDashboard}
        title="Dashboard analytics aren't built yet"
        description="This page will summarize project health, task progress and upcoming deadlines across your workspace."
        plannedItems={["Project overview", "Task statistics", "Charts", "Upcoming deadlines", "Recent activity"]}
      />
    </>
  );
}
