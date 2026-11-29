import type { Metadata } from "next";
import { ListChecks } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { UpcomingFeature } from "@/components/upcoming-feature";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <>
      <PageHeader title="Tasks" description="Track work across all projects, by status, priority and owner." />
      <UpcomingFeature
        icon={ListChecks}
        title="Task management isn't available yet"
        description="Tasks will be assignable to teammates, with priorities, deadlines and a drag-and-drop Kanban board."
        plannedItems={["Kanban board", "Assignees", "Priorities", "Deadlines"]}
      />
    </>
  );
}
