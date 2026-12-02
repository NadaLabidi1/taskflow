"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { findNavItem, navSections } from "@/config/navigation";

// Client Component: it needs usePathname() to highlight the current page.
// It imports the nav config directly instead of receiving it as props,
// because icon components are functions — and functions can't be passed
// from a Server Component to a Client Component.
export function NavMain({ badges = {} }: { badges?: Partial<Record<string, number>> }) {
  const pathname = usePathname();
  const activeHref = findNavItem(pathname)?.href;
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <>
      {navSections.map((section) => (
        <SidebarGroup key={section.label}>
          <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {section.items.map((item) => {
                const isActive = item.href === activeHref;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.title}
                      // Active item: a small white "sheet" on the grey desk, blue icon.
                      // Touch screens get 44px rows (taste-skill tap-size rule).
                      className="text-sidebar-foreground/85 transition-colors duration-(--dur-in) ease-(--ease-ui) pointer-coarse:h-11 data-active:bg-background data-active:text-foreground data-active:shadow-[0_1px_2px_rgb(0_0_0/0.06)] data-active:ring-1 data-active:ring-sidebar-border data-active:[&_svg]:text-sidebar-primary"
                      render={
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          // On mobile the sidebar is a drawer: close it after navigating.
                          onClick={() => isMobile && setOpenMobile(false)}
                        />
                      }
                    >
                      <item.icon aria-hidden />
                      <span>{item.title}</span>
                      {badges[item.href] ? (
                        <span className="sr-only">, {badges[item.href]} unread</span>
                      ) : null}
                    </SidebarMenuButton>
                    {badges[item.href] ? (
                      <SidebarMenuBadge aria-hidden className="bg-primary text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground">
                        {badges[item.href]! > 99 ? "99+" : badges[item.href]}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
