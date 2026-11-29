import { buildDashboardData, type DashboardData } from "@/features/dashboard/metrics";
import { getWorkspaceData } from "@/features/workspace/queries";

// The dashboard's single data entry point. Components only ever call this.
export async function getDashboardData(): Promise<DashboardData> {
  return buildDashboardData(await getWorkspaceData());
}
