import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard, AuthLink } from "@/features/auth/components/auth-card";
import { SignupForm } from "@/features/auth/components/auth-forms";
import { safeNextPath } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Create an account" };

type SearchParams = PageProps<"/signup">["searchParams"];

// ?next= carries an invitation link through sign-up (checked against open
// redirects). As on the sign-in page, only the parts that read it wait for
// the request; the form is in the prerendered shell and is never replaced
// (it reads ?next= from the address bar itself).

async function readNext(searchParams: SearchParams) {
  const { next } = await searchParams;
  return typeof next === "string" ? safeNextPath(next, "/onboarding") : undefined;
}

const DEFAULT_DESCRIPTION = "Projects, tasks and deadlines for your whole team, in one place.";

async function Description({ searchParams }: { searchParams: SearchParams }) {
  const next = await readNext(searchParams);
  return next?.startsWith("/invite/")
    ? "Create an account with the email address you were invited with."
    : DEFAULT_DESCRIPTION;
}

async function SignInLink({ searchParams }: { searchParams: SearchParams }) {
  const next = await readNext(searchParams);
  return <AuthLink href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Sign in</AuthLink>;
}

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthCard
      title="Create your account"
      description={
        <Suspense fallback={DEFAULT_DESCRIPTION}>
          <Description searchParams={searchParams} />
        </Suspense>
      }
      footer={
        <>
          Already have an account?{" "}
          <Suspense fallback={<AuthLink href="/login">Sign in</AuthLink>}>
            <SignInLink searchParams={searchParams} />
          </Suspense>
        </>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
