"use client"; // Error boundaries must be Client Components.

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

// Shown inside the app shell (sidebar stays usable) when a page fails to load,
// e.g. the database is unreachable (PRD §11.5 error states, §16 reliability).
// The message stays generic on purpose: technical details go to the console,
// not to the screen.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Hook for an error-reporting service later (M12).
    console.error(error);
  }, [error]);

  return (
    <Empty className="min-h-80 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TriangleAlert aria-hidden />
        </EmptyMedia>
        <EmptyTitle>This page couldn&apos;t load</EmptyTitle>
        <EmptyDescription>
          Something went wrong while loading your workspace. Your data is safe. Try again, and if
          it keeps happening, check your connection.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={() => retry()}>
          <RotateCcw aria-hidden />
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  );
}
