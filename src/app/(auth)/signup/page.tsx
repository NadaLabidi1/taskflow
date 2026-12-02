import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard, AuthLink } from "@/features/auth/components/auth-card";
import { SignupForm } from "@/features/auth/components/auth-forms";
import { safeNextPath } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Create an account" };

/** ?next= carries an invitation link through sign-up (checked against open redirects). */
async function NextAware({
  searchParams,
  children,
}: {
  searchParams: PageProps<"/signup">["searchParams"];
  children: (next: string | undefined) => React.ReactNode;
}) {
  const { next } = await searchParams;
  return children(typeof next === "string" ? safeNextPath(next, "/onboarding") : undefined);
}

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <Suspense fallback={<AuthCard title="Create your account"><SignupForm /></AuthCard>}>
      <NextAware searchParams={searchParams}>
        {(next) => (
          <AuthCard
            title="Create your account"
            description={
              next?.startsWith("/invite/")
                ? "Create an account with the email address you were invited with."
                : "Projects, tasks and deadlines for your whole team, in one place."
            }
            footer={
              <>
                Already have an account?{" "}
                <AuthLink href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Sign in</AuthLink>
              </>
            }
          >
            <SignupForm next={next} />
          </AuthCard>
        )}
      </NextAware>
    </Suspense>
  );
}
