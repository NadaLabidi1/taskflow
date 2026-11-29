"use client";

import { ChevronsUpDown, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";

import { MemberAvatar } from "@/components/member-avatar";
import { useTheme } from "@/components/theme/use-theme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";
import type { SessionUser } from "@/lib/session";
import { isThemePreference } from "@/lib/theme";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

// Client Component: the menu opens on click and the theme switch reads the
// browser. The user arrives as plain props from the server.
export function NavUser({ user }: { user: SessionUser }) {
  const { preference, setPreference } = useTheme();
  const { isMobile } = useSidebar();
  const subtitle = user.jobTitle ?? WORKSPACE_ROLE_LABELS[user.role];

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={user.name}
                className="pointer-coarse:h-14 data-popup-open:bg-sidebar-accent"
              />
            }
          >
            <MemberAvatar member={user} className="size-8" />
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-medium">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {user.isSample ? `Sample · ${subtitle}` : subtitle}
              </span>
            </span>
            <ChevronsUpDown aria-hidden className="ml-auto text-muted-foreground" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side={isMobile ? "top" : "right"}
            align="end"
            sideOffset={8}
            className="w-60"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
                <MemberAvatar member={user} />
                <span className="grid min-w-0 leading-tight">
                  <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
                  <span className="truncate text-xs">{subtitle}</span>
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuLabel>Theme</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={preference}
                onValueChange={(value) => {
                  // Base UI types `value` as any: validate before using it.
                  if (isThemePreference(value)) setPreference(value);
                }}
              >
                {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                  <DropdownMenuRadioItem key={value} value={value} closeOnClick={false}>
                    <Icon aria-hidden />
                    {label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />

            {/* Not faked: these need accounts (Phase 6), so they say so. */}
            <DropdownMenuGroup>
              <DropdownMenuItem disabled>
                <UserRound aria-hidden />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <LogOut aria-hidden />
                Sign out
              </DropdownMenuItem>
              <p className="px-2 pt-1 pb-1.5 text-xs text-muted-foreground">
                Available once accounts are added.
              </p>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
