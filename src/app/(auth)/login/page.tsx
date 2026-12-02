import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard, AuthLink } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/auth-forms";
import { safeNextPath } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  link: "That link is invalid or has expired. Request a new one.",
  session: "Your session has ended. Please sign in again.",
};

// searchParams are request data: read them inside Suspense so the rest of
// the page can be prerendered (Cache Components).
async function LoginFormWithParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeNextPath(params.next) : undefined;
  const notice = typeof params.error === "string" ? NOTICES[params.error] : undefined;
  return <LoginForm next={next} notice={notice} />;
}

/** "Create an account" keeps ?next= (e.g. an invitation link). */
async function SignupLink({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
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
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
