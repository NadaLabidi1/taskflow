import type { LucideIcon } from "lucide-react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

type UpcomingFeatureProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  /** What this section will contain once it's built. */
  plannedItems: string[];
};

// Honest placeholder for a section that isn't built yet: states plainly that
// it's not available and what it will contain — no fake data, no dead buttons.
export function UpcomingFeature({
  icon: Icon,
  title,
  description,
  plannedItems,
}: UpcomingFeatureProps) {
  return (
    <Empty className="min-h-80 border bg-muted/30">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="bg-background shadow-xs ring-1 ring-border">
          <Icon aria-hidden />
        </EmptyMedia>
        <EmptyTitle className="text-base">{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Planned">
          {plannedItems.map((item) => (
            <li
              key={item}
              className="rounded-full border bg-background px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {item}
            </li>
          ))}
        </ul>
      </EmptyContent>
    </Empty>
  );
}
