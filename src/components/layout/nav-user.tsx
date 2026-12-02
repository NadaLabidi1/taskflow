"use client";

import { Building2, ChevronsUpDown, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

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
import { signOut } from "@/features/auth/actions";
import { switchWorkspace } from "@/features/team/actions";
import type { SessionUser } from "@/lib/auth/session";
import { isThemePreference } from "@/lib/theme";
import type { Workspace } from "@/types/domain";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

// Client Component: the menu opens on click and the theme switch reads the
// browser. The user arrives as plain props from the server.
export function NavUser({
  user,
  workspace,
  workspaces,
}: {
  user: SessionUser;
  workspace: Workspace;
  /** Every workspace the user belongs to; a switcher appears when there are several. */
  workspaces: Workspace[];
}) {
  const workspaceName = workspace.name;
  const [switching, startSwitch] = useTransition();
  const { preference, setPreference } = useTheme();
  const { isMobile } = useSidebar();
  const subtitle = user.jobTitle ?? WORKSPACE_ROLE_LABELS[user.role];
  const [signingOut, startSignOut] = useTransition();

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
                {subtitle}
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
                  <span className="truncate text-xs">{user.email}</span>
                  <span className="truncate text-xs">
                    {WORKSPACE_ROLE_LABELS[user.role]} · {workspaceName}
                  </span>
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />

            {workspaces.length > 1 && (
              <>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Workspace</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={workspace.id}
                    onValueChange={(value) => {
                      if (typeof value === "string" && value !== workspace.id) {
                        startSwitch(() => switchWorkspace(value).then(() => undefined));
                      }
                    }}
                  >
                    {workspaces.map((w) => (
                      <DropdownMenuRadioItem key={w.id} value={w.id} disabled={switching}>
                        <Building2 aria-hidden />
                        <span className="truncate">{w.name}</span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
              </>
            )}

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

            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/settings" />}>
                <Settings aria-hidden />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={signingOut}
                // A Server Action called directly: it clears the session
                // cookie on the server and redirects to /login.
                onClick={() => startSignOut(() => signOut())}
              >
                <LogOut aria-hidden />
                {signingOut ? "Signing out…" : "Sign out"}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
