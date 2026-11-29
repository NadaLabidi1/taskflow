import { AlertTriangle } from "lucide-react";

import { MemberStack } from "@/components/member-stack";
import { Card } from "@/components/ui/card";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";
import type { ProjectSummary } from "@/features/projects/queries";
import { daysBetween, formatCalendarDate } from "@/lib/dates";
import type { CalendarDate } from "@/types/domain";

function dueLabel(due: CalendarDate, today: CalendarDate, completed: boolean) {
  if (completed) return `Delivered ${formatCalendarDate(due)}`;
  const days = daysBetween(today, due);
  if (days < 0) return `Due ${formatCalendarDate(due)} · late`;
  if (days === 0) return "Due today";
  return `Due ${formatCalendarDate(due)} · ${days} ${days === 1 ? "day" : "days"} left`;
}

// Not a link yet: project detail pages arrive in Phase 4. Per the taste
// motion rules, a card without a link doesn't react to hover.
export function ProjectCard({ summary, today }: { summary: ProjectSummary; today: CalendarDate }) {
  const { project, team, doneTasks, totalTasks, openTasks, overdueTasks, progress } = summary;
  const percent = Math.round(progress * 100);
  const completed = project.status === "completed";

  return (
    <Card className="w-full gap-4 px-5 py-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{project.client}</p>
          <h2 className="truncate font-heading text-base font-medium tracking-[-0.01em]">
            {project.name}
          </h2>
        </div>
        <ProjectStatusBadge status={project.status} />
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">
            {doneTasks} of {totalTasks} tasks done
          </span>
          <span className="font-medium tabular-nums">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${project.name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-1.5 overflow-hidden rounded-full bg-chart-track"
        >
          <div className="h-full rounded-full bg-chart-series" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4">
        <MemberStack members={team} />
        <div className="flex min-w-0 flex-col items-end text-xs">
          <span className="truncate text-muted-foreground">
            {dueLabel(project.dueDate, today, completed)}
          </span>
          {!completed && (
            <span className="text-muted-foreground">
              {overdueTasks > 0 ? (
                <span className="inline-flex items-center gap-1 font-medium text-destructive">
                  <AlertTriangle aria-hidden className="size-3" />
                  {overdueTasks} overdue
                </span>
              ) : (
                `${openTasks} open`
              )}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
