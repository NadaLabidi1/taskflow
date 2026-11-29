import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { SampleDataBadge } from "@/components/sample-data-badge";
import { DashboardContent } from "@/features/dashboard/components/dashboard-content";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      {/* Prerendered: static, ships instantly. */}
      <PageHeader
        title="Dashboard"
        description="An overview of your workspace's projects and progress."
        actions={<SampleDataBadge />}
      />
      {/* Rendered per request: depends on today's date (and, in Phase 6, the user). */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}
