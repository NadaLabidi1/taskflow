import { Suspense } from "react";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { HeaderBreadcrumb } from "@/components/layout/header-breadcrumb";

// Search, notifications and the user menu join the right side of this bar in
// later phases, once they have real data behind them.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-sm md:rounded-t-xl md:px-6">
      {/* 44px on touch screens (taste-skill tap-size rule), compact with a mouse. */}
      <SidebarTrigger className="-ml-1.5 text-muted-foreground hover:text-foreground pointer-coarse:size-11" />
      <Separator
        orientation="vertical"
        className="mr-1 data-vertical:h-4 data-vertical:self-center"
      />
      <Suspense>
        <HeaderBreadcrumb />
      </Suspense>
    </header>
  );
}
