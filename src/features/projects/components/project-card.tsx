import { AlertTriangle } from "lucide-react";
import Link from "next/link";

import { MemberStack } from "@/components/member-stack";
import { Card } from "@/components/ui/card";
import { PROJECT_COLOR_CLASSES } from "@/features/projects/colors";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";
import type { ProjectSummary } from "@/features/projects/queries";
import { isOpenProject } from "@/lib/business-rules";
import { daysBetween, formatCalendarDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { CalendarDate } from "@/types/domain";

export function dueLabel(due: CalendarDate | null, today: CalendarDate, closed: boolean) {
  if (due === null) return "No deadline";
  if (closed) return `Due ${formatCalendarDate(due)}`;
  const days = daysBetween(today, due);
  if (days < 0) return `Due ${formatCalendarDate(due)} · late`;
  if (days === 0) return "Due today";
  return `Due ${formatCalendarDate(due)} · ${days} ${days === 1 ? "day" : "days"} left`;
}

// The whole card opens the project (PROJ-09), through ONE link on the title
// stretched over the card ("stretched link"): a screen reader hears
// "Website Redesign, link", not every number on the card.
export function ProjectCard({ summary, today }: { summary: ProjectSummary; today: CalendarDate }) {
  const { project, team, doneTasks, totalTasks, openTasks, overdueTasks, progress } = summary;
  const percent = Math.round(progress * 100);
  const completed = !isOpenProject(project);

  return (
    <Card className="relative w-full gap-4 px-5 py-5 transition-shadow duration-(--dur-in) ease-(--ease-ui) focus-within:ring-2 focus-within:ring-ring/50 hover:ring-foreground/20">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            {project.color && (
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", PROJECT_COLOR_CLASSES[project.color])} />
            )}
            <span className="truncate">{project.clientName ?? "Internal"}</span>
          </p>
          <h2 className="truncate font-heading text-base font-medium tracking-[-0.01em]">
            <Link
              href={`/projects/${project.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
            >
              {project.name}
            </Link>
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
