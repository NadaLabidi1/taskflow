import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeChooser } from "@/features/settings/components/theme-chooser";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";
import { requireSession } from "@/lib/auth/session";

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

// Real account data from the session; editing arrives with the settings forms.
async function AccountSettings() {
  const { user, workspace } = await requireSession();

  return (
    <>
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
          Editing workspace and profile details is coming soon. To change your password, use
          &ldquo;Forgot your password?&rdquo; on the sign-in page.
        </p>
      </SettingsSection>
    </>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Appearance, workspace and profile preferences." />
      <div>
        <SettingsSection title="Appearance" description="Choose how TaskFlow looks on this device.">
          <ThemeChooser />
        </SettingsSection>
        <Suspense fallback={<Skeleton className="mt-8 h-96 rounded-xl" />}>
          <AccountSettings />
        </Suspense>
      </div>
    </>
  );
}
