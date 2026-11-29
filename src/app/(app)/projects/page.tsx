import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { UpcomingFeature } from "@/components/upcoming-feature";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" description="Every client project your agency is running." />
      <UpcomingFeature
        icon={FolderKanban}
        title="Projects aren't available yet"
        description="You'll be able to create projects, track their progress and open each one for its tasks and team."
        plannedItems={["Create & edit", "Search & filter", "Sorting", "Project details"]}
      />
    </>
  );
}
