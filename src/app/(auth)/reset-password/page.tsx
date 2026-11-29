import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/auth-forms";

export const metadata: Metadata = { title: "Choose a new password" };

// Reached from the reset email: /auth/confirm turned the link into a short
// recovery session, so this page (not public in proxy.ts) requires one.
// The action re-checks the session before changing anything.
export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="You'll stay signed in on this device.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
