import { FlaskConical } from "lucide-react";

import { Button } from "@/components/ui/button";
import { leaveDemoToSignUp } from "@/features/demo/actions";
import { requireSession } from "@/lib/auth/session";

/**
 * Shown on every page of a demo workspace, so nobody mistakes it for real
 * data (PRD §20: "do not use fake data … unless it is explicitly part of a
 * demo workspace"). Renders nothing in real workspaces.
 */
export async function DemoBanner() {
  const { user, workspace } = await requireSession();
  if (!workspace.isDemo) return null;

  return (
    <aside
      aria-label="Demo workspace"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-primary/5 px-4 py-3 text-sm ring-1 ring-primary/15"
    >
      <FlaskConical aria-hidden className="size-4 shrink-0 text-primary" />
      <p className="min-w-60 flex-1">
        <span className="font-medium">You&apos;re exploring a demo.</span>{" "}
        <span className="text-muted-foreground">
          This copy of Pixel Studio is yours alone, so change anything. It&apos;s deleted after 24 hours.
        </span>
      </p>
      {user.isGuest && (
        <form action={leaveDemoToSignUp}>
          <Button type="submit" size="sm">
            Create your own workspace
          </Button>
        </form>
      )}
    </aside>
  );
}
