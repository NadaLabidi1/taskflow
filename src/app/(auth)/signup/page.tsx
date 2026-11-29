import type { Metadata } from "next";

import { AuthCard, AuthLink } from "@/features/auth/components/auth-card";
import { SignupForm } from "@/features/auth/components/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your account"
      description="Projects, tasks and deadlines for your whole team, in one place."
      footer={
        <>
          Already have an account? <AuthLink href="/login">Sign in</AuthLink>
        </>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
