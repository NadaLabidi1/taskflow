import { Suspense } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { SiteHeader } from "@/components/layout/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DemoBanner } from "@/features/demo/components/demo-banner";

// The app shell for every signed-in page. The "(app)" folder is a route group:
// it shares this layout without adding "/app" to any URL. Auth pages live in
// the (auth) group with their own, sidebar-free layout.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        {/* SidebarInset renders the page's <main> landmark: the white "sheet",
            outlined by a hairline rather than a heavy shadow. */}
        <SidebarInset className="md:peer-data-[variant=inset]:shadow-[0_1px_3px_rgb(0_0_0/0.05)] md:peer-data-[variant=inset]:ring-1 md:peer-data-[variant=inset]:ring-black/[0.07]">
          <SiteHeader />
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8">
            {/* Per request (it depends on the workspace), so it streams in
                while the rest of the shell is prerendered. */}
            <Suspense fallback={null}>
              <DemoBanner />
            </Suspense>
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
