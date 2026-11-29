"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { findNavItem, navSections } from "@/config/navigation";

// Client Component: it needs usePathname() to highlight the current page.
// It imports the nav config directly instead of receiving it as props,
// because icon components are functions — and functions can't be passed
// from a Server Component to a Client Component.
export function NavMain() {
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
                      className="data-active:[&_svg]:text-sidebar-primary"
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
                    </SidebarMenuButton>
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
