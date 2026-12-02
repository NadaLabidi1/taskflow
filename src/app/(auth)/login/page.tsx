import type { Metadata } from "next";
import { Suspense } from "react";

import { FormMessage } from "@/components/forms/form-field";
import { AuthCard, AuthLink } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/auth-forms";
import { DemoButton } from "@/features/demo/components/demo-button";
import { safeNextPath } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Sign in" };

type SearchParams = PageProps<"/login">["searchParams"];

const NOTICES: Record<string, string> = {
  link: "That link is invalid or has expired. Request a new one.",
  session: "Your session has ended. Please sign in again.",
};

// searchParams are request data, so the parts that read them sit in their
// own small Suspense boundaries (Cache Components). The form itself is in the
// prerendered shell: someone can start typing at once, and nothing replaces
// it when those parts arrive. (It reads ?next= from the address bar itself.)

/** Why someone was sent here (?error=). */
async function Notice({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;
  const notice = typeof error === "string" ? NOTICES[error] : undefined;
  return notice ? <FormMessage tone="error">{notice}</FormMessage> : null;
}

/** "Create an account" keeps ?next= (e.g. an invitation link). */
async function SignupLink({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams;
  const safe = typeof next === "string" ? safeNextPath(next, "") : "";
  return <AuthLink href={safe ? `/signup?next=${encodeURIComponent(safe)}` : "/signup"}>Create an account</AuthLink>;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title="Sign in to TaskFlow"
      description="Welcome back. Pick up where your team left off."
      footer={
        <>
          New to TaskFlow?{" "}
          <Suspense fallback={<AuthLink href="/signup">Create an account</AuthLink>}>
            <SignupLink searchParams={searchParams} />
          </Suspense>
        </>
      }
    >
      <LoginForm
        notice={
          <Suspense fallback={null}>
            <Notice searchParams={searchParams} />
          </Suspense>
        }
      />
      {/* PRD §20: a live demo for portfolio visitors, no account needed. */}
      <div className="grid gap-3">
        <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <DemoButton />
        <p className="text-center text-xs text-muted-foreground">
          A private copy of a sample agency workspace. No sign-up needed.
        </p>
      </div>
    </AuthCard>
  );
}
