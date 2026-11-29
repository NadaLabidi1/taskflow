import type { Metadata } from "next";
import { Settings } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { UpcomingFeature } from "@/components/upcoming-feature";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Workspace and account preferences." />
      <UpcomingFeature
        icon={Settings}
        title="Settings aren't available yet"
        description="Workspace details, your profile and preferences will be managed here once accounts are in place."
        plannedItems={["Workspace", "Profile", "Preferences"]}
      />
    </>
  );
}
