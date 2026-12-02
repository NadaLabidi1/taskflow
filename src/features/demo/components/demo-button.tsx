"use client";

import { useActionState, useSyncExternalStore } from "react";

import { FormMessage } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { startDemo, type DemoState } from "@/features/demo/actions";

// The browser's time zone, read without a hydration mismatch (as on sign-up).
const noop = () => () => {};
function useBrowserTimeZone() {
  return useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "");
}

/** "Explore the demo": a guest session and a private copy of Pixel Studio. */
export function DemoButton({ label = "Explore the demo" }: { label?: string }) {
  const [state, action, pending] = useActionState<DemoState, FormData>(startDemo, null);
  const timeZone = useBrowserTimeZone();

  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="timeZone" value={timeZone} />
      {state?.error && <FormMessage tone="error">{state.error}</FormMessage>}
      <Button
        type="submit"
        variant="outline"
        size="lg"
        disabled={pending}
        aria-disabled={pending}
        className="w-full pointer-coarse:h-11"
      >
        {pending ? "Preparing your demo…" : label}
      </Button>
    </form>
  );
}
