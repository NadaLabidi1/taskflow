import { FlaskConical } from "lucide-react";

import { IS_SAMPLE_DATA } from "@/features/workspace/queries";

/** Honest marker shown on every page that displays generated data. */
export function SampleDataBadge() {
  if (!IS_SAMPLE_DATA) return null;
  return (
    <span
      title="These figures are generated examples. Real data arrives once accounts and the database are in place."
      className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground"
    >
      <FlaskConical aria-hidden className="size-3.5" />
      Sample data
    </span>
  );
}
