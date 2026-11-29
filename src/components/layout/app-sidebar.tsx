import Link from "next/link";
import { Suspense } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavMain } from "@/components/layout/nav-main";
import { navSections } from "@/config/navigation";
import { Logo } from "@/components/layout/logo";

// Server Component: the sidebar frame is static and renders on the server.
// Only <NavMain> (active-link highlighting) runs on the client.
export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="TaskFlow"
              render={<Link href="/dashboard" aria-label="TaskFlow home" />}
            >
              <Logo />
              <span className="text-base font-semibold tracking-tight">
                TaskFlow
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {/* usePathname() can suspend under Cache Components on routes with
            dynamic params (e.g. /projects/[id]). This boundary keeps the rest
            of the shell prerendered while the nav resolves. */}
        <Suspense fallback={<NavSkeleton />}>
          <NavMain />
        </Suspense>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}

// Deterministic "ragged" widths: identical on server and client.
const SKELETON_WIDTHS = ["62%", "78%", "54%", "70%", "58%"];

function NavSkeleton() {
  const count = navSections.reduce((n, s) => n + s.items.length, 0);
  return (
    <SidebarMenu className="p-2">
      {Array.from({ length: count }, (_, i) => (
        <SidebarMenuItem key={i}>
          <SidebarMenuSkeleton
            showIcon
            width={SKELETON_WIDTHS[i % SKELETON_WIDTHS.length]}
          />
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
