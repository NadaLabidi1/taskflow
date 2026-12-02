import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import * as z from "zod";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { AcceptInvitationButton } from "@/features/team/components/accept-invitation";
import { requireAuthUser } from "@/lib/auth/session";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join a workspace" };

// Where an invitation link lands. Signed-out visitors are sent to sign in (or
// sign up) first by proxy.ts, and come back here afterwards (?next=).
async function Invitation({ params }: { params: PageProps<"/invite/[token]">["params"] }) {
  const { token } = await params;
  const user = await requireAuthUser();

  const invitation = z.uuid().safeParse(token).success
    ? (await (await createClient()).rpc("get_invitation", { invite_token: token })).data?.[0]
    : undefined;

  if (!invitation || invitation.status !== "pending") {
    const message = !invitation
      ? "This invitation link isn't valid. Check you copied all of it, or ask for a new one."
      : invitation.status === "expired"
        ? "This invitation has expired. Ask whoever invited you for a new link."
        : "This invitation has already been used.";
    return (
      <AuthCard title="Invitation unavailable" description={message}>
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          Go to TaskFlow
        </Link>
      </AuthCard>
    );
  }

  // Only the invited address may join (the database checks this too).
  if (invitation.email !== user.email.toLowerCase()) {
    return (
      <AuthCard
        title="Wrong account"
        description={
          <>
            This invitation is for <strong>{invitation.email}</strong>, but you&apos;re signed in as{" "}
            <strong>{user.email}</strong>. Sign out and sign in (or sign up) with the invited address.
          </>
        }
      >
        <Link href="/auth/signout" prefetch={false} className={buttonVariants({ variant: "outline" })}>
          Sign out
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={`Join ${invitation.workspace_name}`}
      description={`You've been invited as ${WORKSPACE_ROLE_LABELS[invitation.role].toLowerCase()}. You'll see its projects and tasks right away.`}
    >
      <AcceptInvitationButton token={token} workspaceName={invitation.workspace_name} />
    </AuthCard>
  );
}

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<Skeleton className="h-56 rounded-xl" />}>
      <Invitation params={params} />
    </Suspense>
  );
}
