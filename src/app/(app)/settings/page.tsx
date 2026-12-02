import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { PasswordForm, ProfileForm, WorkspaceForm } from "@/features/settings/components/settings-forms";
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

/** Every IANA time zone the runtime knows, plus the user's own if it's an alias. */
function timeZoneOptions(current: string): string[] {
  const zones = Intl.supportedValuesOf("timeZone");
  return zones.includes(current) ? zones : [current, ...zones];
}

// SET-01/02/03: editable where the user is allowed to; the server and the
// database re-check every change.
async function AccountSettings() {
  const { user, workspace } = await requireSession();

  return (
    <>
      <SettingsSection
        title="Workspace"
        description={`Details shared by everyone in the workspace. Your role: ${WORKSPACE_ROLE_LABELS[user.role]}.`}
      >
        <WorkspaceForm name={workspace.name} canEdit={user.role !== "member"} />
      </SettingsSection>

      <SettingsSection title="Profile" description="How you appear to your team.">
        <ProfileForm
          fullName={user.name}
          email={user.email}
          jobTitle={user.jobTitle}
          timeZone={user.timeZone}
          timeZones={timeZoneOptions(user.timeZone)}
        />
      </SettingsSection>

      {/* A guest session (the demo) has no password to change. */}
      {!user.isGuest && (
        <SettingsSection title="Password" description="Change the password you sign in with.">
          <PasswordForm />
        </SettingsSection>
      )}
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
