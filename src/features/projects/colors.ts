import type { ProjectColor } from "@/types/domain";

// Project colours are stored as palette keys, never raw hex, so the database
// can constrain them (M5) and the UI controls how each looks in both themes.
export const PROJECT_COLOR_CLASSES: Record<ProjectColor, string> = {
  blue: "bg-blue-500",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
  slate: "bg-slate-400",
};
