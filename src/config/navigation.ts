import {
  Bell,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Settings,
  UserRoundCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: `/${string}`;
  icon: LucideIcon;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

// Single source of truth for the app's navigation. The sidebar and the
// header breadcrumb both read from here, so a new page is a one-line change.
export const navSections: NavSection[] = [
  {
    label: "Workspace",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "Projects", href: "/projects", icon: FolderKanban },
      { title: "Tasks", href: "/tasks", icon: ListChecks },
    ],
  },
  {
    label: "You",
    items: [
      { title: "My Tasks", href: "/my-tasks", icon: UserRoundCheck },
      { title: "Notifications", href: "/notifications", icon: Bell },
    ],
  },
  {
    label: "Organization",
    items: [
      { title: "Team", href: "/team", icon: Users },
      { title: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

/** Finds the nav item for a pathname, including nested routes like /projects/123. */
export function findNavItem(pathname: string): NavItem | undefined {
  return navSections
    .flatMap((section) => section.items)
    .find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
}
