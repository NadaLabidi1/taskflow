import type { Metadata } from "next";
import { Users } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { UpcomingFeature } from "@/components/upcoming-feature";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <>
      <PageHeader title="Team" description="The people in your workspace and what they're working on." />
      <UpcomingFeature
        icon={Users}
        title="Team management isn't available yet"
        description="You'll be able to invite teammates, manage roles and see who's working on what."
        plannedItems={["Invitations", "Roles", "Workload"]}
      />
    </>
  );
}
