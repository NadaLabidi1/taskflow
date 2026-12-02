import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { CreateWorkspaceForm } from "@/features/auth/components/auth-forms";
import { getMembership, requireAuthUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Set up your workspace" };

// New accounts land here (PRD journey 1): one question, then the dashboard.
async function Onboarding() {
  const user = await requireAuthUser();
  if (await getMembership(user.id)) redirect("/dashboard");

  const firstName = user.name.split(/\s+/)[0];
  return (
    <AuthCard
      title={`Welcome, ${firstName}`}
      description="Create a workspace for your team's projects. You can invite people later."
    >
      <CreateWorkspaceForm />
    </AuthCard>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
      <Onboarding />
    </Suspense>
  );
}
