import type { ProjectProgress } from "@/features/dashboard/metrics";
import { formatCalendarDate } from "@/lib/dates";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";

/** A meter list: one row per project — name, bar, figure — bars aligned. */
export function ProjectProgressList({ items }: { items: ProjectProgress[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No active projects yet.</p>;
  }

  return (
    <ul className="divide-y">
      {items.map(({ project, progress, doneTasks, totalTasks, overdueTasks }) => {
        const percent = Math.round(progress * 100);
        return (
          <li key={project.id} className="grid gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[1fr_12rem]">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{project.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[
                  project.clientName,
                  project.dueDate ? `Due ${formatCalendarDate(project.dueDate)}` : "No deadline",
                  project.status !== "active" ? PROJECT_STATUS_LABELS[project.status] : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                {overdueTasks > 0 && (
                  <span className="text-destructive"> · {overdueTasks} overdue</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div
                role="progressbar"
                aria-label={`${project.name} progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-valuetext={`${percent}% — ${doneTasks} of ${totalTasks} tasks done`}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-chart-track"
              >
                <div
                  className="h-full rounded-full bg-chart-series"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="w-9 text-right text-sm font-medium tabular-nums">{percent}%</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
