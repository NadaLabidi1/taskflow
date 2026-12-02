import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { CreateWorkspaceForm } from "@/features/auth/components/auth-forms";
import { leaveDemoToSignUp } from "@/features/demo/actions";
import { DemoButton } from "@/features/demo/components/demo-button";
import { Button } from "@/components/ui/button";
import { getMembership, requireAuthUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Set up your workspace" };

// New accounts land here (PRD journey 1): one question, then the dashboard.
async function Onboarding() {
  const user = await requireAuthUser();
  if (await getMembership(user.id)) redirect("/dashboard");

  // A guest without a workspace: their demo expired (or they deleted it).
  // Guests can't create real workspaces, so offer a fresh demo instead.
  if (user.isGuest) {
    return (
      <AuthCard
        title="Your demo has ended"
        description="Demo copies are deleted after 24 hours. Start a fresh one, or create an account for your own workspace."
      >
        <div className="grid gap-3">
          <DemoButton label="Start a new demo" />
          <form action={leaveDemoToSignUp}>
            <Button type="submit" variant="ghost" size="lg" className="w-full">
              Create an account
            </Button>
          </form>
        </div>
      </AuthCard>
    );
  }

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
