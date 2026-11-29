import { ArrowDown, ArrowUp, ChevronsUp, Minus } from "lucide-react";

import { MemberAvatar } from "@/components/member-avatar";
import { daysBetween, formatCalendarDate, formatDayDistance } from "@/lib/dates";
import { TASK_PRIORITY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { CalendarDate, Member, TaskPriority } from "@/types/domain";

const PRIORITY_ICON = { urgent: ChevronsUp, high: ArrowUp, medium: Minus, low: ArrowDown };

/** Priority as icon + word, never colour alone. Only "urgent" takes colour. */
export function PriorityLabel({ priority }: { priority: TaskPriority }) {
  const Icon = PRIORITY_ICON[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs whitespace-nowrap",
        priority === "urgent" ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}

export function DueLabel({
  due,
  today,
  isOverdue,
  done = false,
}: {
  due: CalendarDate | null;
  today: CalendarDate;
  isOverdue: boolean;
  done?: boolean;
}) {
  if (!due) return <span className="text-xs text-muted-foreground">No due date</span>;
  const late = daysBetween(due, today);
  return (
    <time
      dateTime={due}
      title={`Due ${formatCalendarDate(due)}`}
      className={cn(
        "text-xs whitespace-nowrap",
        isOverdue ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      {done
        ? formatCalendarDate(due)
        : isOverdue
          ? `${late} ${late === 1 ? "day" : "days"} overdue`
          : formatDayDistance(due, today)}
    </time>
  );
}

export function AssigneeAvatar({ member, className }: { member: Member | null; className?: string }) {
  if (member) return <MemberAvatar member={member} className={className} />;
  return (
    <span
      title="Unassigned"
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed text-xs text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden>?</span>
      <span className="sr-only">Unassigned</span>
    </span>
  );
}
