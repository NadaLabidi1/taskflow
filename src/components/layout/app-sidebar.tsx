import Link from "next/link";
import { Suspense } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavMain } from "@/components/layout/nav-main";
import { navSections } from "@/config/navigation";
import { LogoMark } from "@/components/layout/logo";
import { NavUser } from "@/components/layout/nav-user";
import { getUnreadCount } from "@/features/notifications/queries";
import { getMemberships, requireSession } from "@/lib/auth/session";

// Server Component: the sidebar frame is static and renders on the server.
// Only <NavMain> (active-link highlighting) runs on the client.
// variant="inset": the sidebar is the grey "desk"; pages sit on a white sheet.
export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="TaskFlow"
              className="gap-2.5 hover:bg-transparent active:bg-transparent"
              render={<Link href="/dashboard" aria-label="TaskFlow home" />}
            >
              <span className="flex size-8 shrink-0 items-center justify-center">
                <LogoMark />
              </span>
              <span className="text-[0.95rem] font-semibold tracking-[-0.02em]">TaskFlow</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {/* usePathname() can suspend under Cache Components on routes with
            dynamic params (e.g. /projects/[id]). This boundary keeps the rest
            of the shell prerendered while the nav resolves. */}
        <Suspense fallback={<NavSkeleton />}>
          <NavWithBadges />
        </Suspense>
      </SidebarContent>

      <SidebarFooter>
        {/* Reads the session cookie: request data, so it streams in behind
            Suspense while the rest of the shell is prerendered. */}
        <Suspense fallback={<SidebarMenuSkeleton showIcon width="70%" />}>
          <SignedInUser />
        </Suspense>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

/** The nav plus per-request counts (unread notifications). */
async function NavWithBadges() {
  const unread = await getUnreadCount();
  return <NavMain badges={{ "/notifications": unread }} />;
}

async function SignedInUser() {
  const { user, workspace } = await requireSession();
  const memberships = await getMemberships(user.id);
  return (
    <NavUser
      user={user}
      workspace={workspace}
      workspaces={memberships.map((m) => m.workspace)}
    />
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
