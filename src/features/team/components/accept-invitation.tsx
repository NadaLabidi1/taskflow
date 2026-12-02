"use client";

import { useState, useTransition } from "react";

import { FormMessage } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/features/team/actions";

export function AcceptInvitationButton({ token, workspaceName }: { token: string; workspaceName: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid gap-3">
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button
        size="lg"
        className="w-full pointer-coarse:h-11"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            // On success the action redirects to the dashboard of the new workspace.
            const result = await acceptInvitation(token);
            if (result && !result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Joining…" : `Join ${workspaceName}`}
      </Button>
    </div>
  );
}
