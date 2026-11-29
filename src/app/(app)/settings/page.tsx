import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemeChooser } from "@/features/settings/components/theme-chooser";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";
import { getCurrentUser, getCurrentWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 border-b py-8 first:pt-0 last:border-b-0 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-10">
      <div className="space-y-1">
        <h2 className="font-heading text-base font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

/** A labelled read-only field: shows the real value, says why it can't change yet. */
function ReadOnlyField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input id={id} value={value} readOnly aria-describedby="locked-note" className="bg-muted/40" />
    </div>
  );
}

export default function SettingsPage() {
  const user = getCurrentUser();
  const workspace = getCurrentWorkspace();

  return (
    <>
      <PageHeader title="Settings" description="Appearance, workspace and profile preferences." />
      <div>
        <SettingsSection title="Appearance" description="Choose how TaskFlow looks on this device.">
          <ThemeChooser />
        </SettingsSection>

        <SettingsSection title="Workspace" description="Details shared by everyone in the workspace.">
          <Card className="gap-4 px-5 py-5">
            <ReadOnlyField id="ws-name" label="Workspace name" value={workspace.name} />
            <ReadOnlyField id="ws-role" label="Your role" value={WORKSPACE_ROLE_LABELS[user.role]} />
          </Card>
        </SettingsSection>

        <SettingsSection title="Profile" description="How you appear to your team.">
          <Card className="gap-4 px-5 py-5">
            <ReadOnlyField id="pf-name" label="Name" value={user.name} />
            <ReadOnlyField id="pf-email" label="Email" value={user.email} />
            <ReadOnlyField id="pf-title" label="Job title" value={user.jobTitle ?? "Not set"} />
            <ReadOnlyField id="pf-tz" label="Time zone for deadlines" value={user.timeZone} />
          </Card>
          <p id="locked-note" className="mt-3 text-xs text-muted-foreground">
            Workspace and profile details become editable once accounts are added. The values shown
            are sample data.
          </p>
        </SettingsSection>
      </div>
    </>
  );
}
