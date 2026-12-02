import { AlertTriangle } from "lucide-react";
import Link from "next/link";

import { MemberAvatar } from "@/components/member-avatar";
import { Card } from "@/components/ui/card";
import { PROJECT_COLOR_CLASSES } from "@/features/projects/colors";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";
import type { ProjectSummary } from "@/features/projects/queries";
import { isOpenProject } from "@/lib/business-rules";
import { formatCalendarDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { CalendarDate } from "@/types/domain";

const COLUMNS = "md:grid-cols-[minmax(0,1fr)_7.5rem_10rem_11rem_2rem]";

/**
 * The list view (PRD §9.4): denser than cards, for scanning many projects.
 * Wide screens get columns; phones get the same facts as two lines.
 */
export function ProjectList({ summaries, today }: { summaries: ProjectSummary[]; today: CalendarDate }) {
  return (
    <Card className="gap-0 py-0">
      <div className={cn("hidden gap-4 border-b px-5 py-2.5 text-xs text-muted-foreground md:grid", COLUMNS)}>
        <span>Project</span>
        <span>Status</span>
        <span>Progress</span>
        <span className="text-right">Deadline</span>
        <span className="sr-only">Owner</span>
      </div>
      <ul className="divide-y">
        {summaries.map(({ project, owner, doneTasks, totalTasks, overdueTasks, progress }) => {
          const percent = Math.round(progress * 100);
          const closed = !isOpenProject(project);
          return (
            <li
              key={project.id}
              className={cn(
                "relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-5 py-3.5 transition-colors hover:bg-muted/40",
                COLUMNS,
              )}
            >
              <div className="min-w-0">
                <Link
                  href={`/projects/${project.id}`}
                  // Stretched link: the whole row is clickable, announced once.
                  className="flex items-center gap-2 truncate text-sm font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
                >
                  {project.color && (
                    <span aria-hidden className={cn("size-2 shrink-0 rounded-full", PROJECT_COLOR_CLASSES[project.color])} />
                  )}
                  <span className="truncate">{project.name}</span>
                </Link>
                <p className="truncate text-xs text-muted-foreground">{project.clientName ?? "Internal"}</p>
              </div>

              <div className="justify-self-end md:justify-self-start">
                <ProjectStatusBadge status={project.status} />
              </div>

              <div className="col-span-2 flex items-center gap-2 md:col-span-1">
                <div
                  role="progressbar"
                  aria-label={`${project.name} progress`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  aria-valuetext={`${percent}%, ${doneTasks} of ${totalTasks} tasks done`}
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-chart-track"
                >
                  <div className="h-full rounded-full bg-chart-series" style={{ width: `${percent}%` }} />
                </div>
                <span className="w-9 text-right text-xs tabular-nums">{percent}%</span>
              </div>

              <div className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground md:col-span-1 md:justify-end">
                {/* Just the date: the list is for scanning; the card and page give "N days left". */}
                <span className={cn("truncate", !closed && project.dueDate !== null && project.dueDate < today && "font-medium text-destructive")}>
                  {project.dueDate ? formatCalendarDate(project.dueDate) : "No deadline"}
                </span>
                {!closed && overdueTasks > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 font-medium text-destructive">
                    <AlertTriangle aria-hidden className="size-3" />
                    {overdueTasks} overdue
                  </span>
                )}
              </div>

              <div className="hidden justify-self-end md:block">
                {owner && <MemberAvatar member={owner} />}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
