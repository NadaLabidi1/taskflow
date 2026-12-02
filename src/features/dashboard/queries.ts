import "server-only";

import { buildDashboardData, type DashboardData } from "@/features/dashboard/metrics";
import { projectOptionsFor } from "@/features/tasks/queries";
import { getWorkspaceData } from "@/features/workspace/queries";
import { requireSession } from "@/lib/auth/session";
import { formatLongDate, greetingFor } from "@/lib/dates";
import type { Member, Project } from "@/types/domain";

export type DashboardPageData = DashboardData & {
  /** PRD §9.3 A: "Good morning, Alex" and today's date, in the user's time zone. */
  welcome: { greeting: string; firstName: string; dateLabel: string };
  /** For the quick actions. canManage is a UI hint; the actions re-check. */
  canManage: boolean;
  members: Member[];
  projectOptions: Pick<Project, "id" | "name">[];
};

// The dashboard's single data entry point. Components only ever call this.
export async function getDashboardData(): Promise<DashboardPageData> {
  const [data, { user }] = await Promise.all([getWorkspaceData(), requireSession()]);
  return {
    ...buildDashboardData(data),
    welcome: {
      greeting: greetingFor(data.now, data.timeZone),
      firstName: user.name.split(/\s+/)[0],
      dateLabel: formatLongDate(data.today),
    },
    canManage: user.role !== "member",
    members: data.members,
    projectOptions: projectOptionsFor(data.projects),
  };
}
