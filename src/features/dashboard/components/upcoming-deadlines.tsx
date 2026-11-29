import { CalendarCheck } from "lucide-react";

import { MemberAvatar } from "@/components/member-avatar";
import type { DeadlineItem } from "@/features/dashboard/metrics";
import { daysBetween, formatCalendarDate, formatDayDistance } from "@/lib/dates";
import { TASK_PRIORITY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { CalendarDate } from "@/types/domain";

const overdueLabel = (days: number) => `${days} ${days === 1 ? "day" : "days"} overdue`;

export function UpcomingDeadlines({ items, today }: { items: DeadlineItem[]; today: CalendarDate }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <CalendarCheck aria-hidden className="size-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Nothing due in the next 7 days.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y">
      {items.map(({ task, project, assignee, dueDate, isOverdue }) => (
        <li key={task.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{task.title}</p>
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span className="truncate">{project.name}</span>
              {task.priority === "urgent" && (
                <span className="shrink-0 rounded bg-destructive/10 px-1 font-medium text-destructive">
                  {TASK_PRIORITY_LABELS.urgent}
                </span>
              )}
            </p>
          </div>
          <time
            dateTime={dueDate}
            title={`Due ${formatCalendarDate(dueDate)}`}
            className={cn(
              "shrink-0 text-right text-xs whitespace-nowrap",
              isOverdue ? "font-medium text-destructive" : "text-muted-foreground",
            )}
          >
            {isOverdue ? overdueLabel(daysBetween(dueDate, today)) : formatDayDistance(dueDate, today)}
          </time>
          {assignee ? (
            <MemberAvatar member={assignee} />
          ) : (
            <span
              title="Unassigned"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground"
            >
              <span aria-hidden className="text-xs">?</span>
              <span className="sr-only">Unassigned</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
