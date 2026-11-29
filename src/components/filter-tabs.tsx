import Link from "next/link";

import { cn } from "@/lib/utils";

export type FilterTab = {
  label: string;
  href: string;
  active: boolean;
  count?: number;
};

// A segmented control made of links: the filter lives in the URL, so it works
// without JavaScript, survives a reload and can be shared.
export function FilterTabs({ tabs, label }: { tabs: FilterTab[]; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex w-fit max-w-full overflow-x-auto rounded-lg bg-muted p-0.5">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          scroll={false}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm whitespace-nowrap transition-colors duration-(--dur-in) ease-(--ease-ui) pointer-coarse:h-11",
            tab.active
              ? "bg-background font-medium text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-border"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="text-xs text-muted-foreground tabular-nums">{tab.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
