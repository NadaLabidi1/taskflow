import { AlertTriangle, ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { DashboardKpis } from "@/features/dashboard/metrics";
import { cn } from "@/lib/utils";

type Stat = {
  label: string;
  value: number;
  footnote: React.ReactNode;
  /** The value needs attention (e.g. overdue work). */
  alert?: boolean;
};

// Hairlines between cells: a 2×2 grid on small screens, one row from xl.
const CELL_BORDERS = [
  "border-r border-b xl:border-b-0",
  "border-b xl:border-b-0 xl:border-r",
  "border-r",
  "",
];

/** "+3 vs previous 7 days" — direction shown by icon and sign, not colour alone. */
function Delta({ current, previous }: { current: number; previous: number }) {
  const diff = current - previous;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  return (
    <span className="inline-flex items-center gap-1">
      <Icon aria-hidden className="size-3.5" />
      <span>
        <span className="font-medium text-foreground">
          {diff > 0 ? "+" : ""}
          {diff}
        </span>{" "}
        vs previous 7 days
      </span>
    </span>
  );
}

// One strip, four cells: fewer boxes than four separate cards, numbers first.
export function KpiCards({ kpis }: { kpis: DashboardKpis }) {
  const stats: Stat[] = [
    { label: "Active projects", value: kpis.activeProjects, footnote: `${kpis.onHoldProjects} on hold` },
    { label: "Open tasks", value: kpis.openTasks, footnote: `${kpis.unassignedOpenTasks} unassigned` },
    {
      // Rolling 7 days — not the calendar week the chart uses, so it says so.
      label: "Completed, 7 days",
      value: kpis.completedLast7Days,
      footnote: <Delta current={kpis.completedLast7Days} previous={kpis.completedPrevious7Days} />,
    },
    {
      label: "Overdue tasks",
      value: kpis.overdueTasks,
      footnote: `${kpis.dueToday} due today`,
      alert: kpis.overdueTasks > 0,
    },
  ];

  return (
    <Card className="grid grid-cols-2 gap-0 py-0 xl:grid-cols-4">
      <h2 className="sr-only">Key metrics</h2>
      {stats.map((stat, i) => (
        <div key={stat.label} className={cn("flex flex-col gap-1.5 p-4 sm:p-5", CELL_BORDERS[i])}>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {stat.alert && <AlertTriangle aria-hidden className="size-3.5 text-destructive" />}
            {stat.label}
          </p>
          <p
            className={cn(
              "font-heading text-[2rem] leading-none font-medium tracking-[-0.03em] [font-stretch:96%]",
              stat.alert && "text-destructive",
            )}
          >
            {stat.value.toLocaleString("en-US")}
          </p>
          <div className="mt-1 text-xs text-muted-foreground">{stat.footnote}</div>
        </div>
      ))}
    </Card>
  );
}
