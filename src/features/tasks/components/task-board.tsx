import { AssigneeAvatar, DueLabel, PriorityLabel } from "@/features/tasks/components/task-meta";
import type { TaskRow } from "@/features/tasks/queries";
import { TASK_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { TASK_STATUSES, type CalendarDate } from "@/types/domain";

const COLUMN_DOT = {
  todo: "bg-chart-seq-1",
  in_progress: "bg-chart-seq-2",
  in_review: "bg-chart-seq-3",
  done: "bg-muted-foreground",
} as const;

// Read-only Kanban: cards don't look or act draggable. Drag-and-drop arrives
// with task editing in Phase 5. Columns scroll sideways on small screens.
export function TaskBoard({ rows, today }: { rows: TaskRow[]; today: CalendarDate }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
      <div className="grid min-w-[56rem] grid-cols-4 gap-4">
        {TASK_STATUSES.map((status) => {
          const column = rows.filter((r) => r.task.status === status);
          return (
            <section
              key={status}
              aria-labelledby={`col-${status}`}
              className="flex flex-col gap-2 rounded-xl bg-muted/60 p-2"
            >
              <h2 id={`col-${status}`} className="flex items-center gap-2 px-1.5 py-1 text-sm font-medium">
                <span aria-hidden className={cn("size-2 rounded-full", COLUMN_DOT[status])} />
                {TASK_STATUS_LABELS[status]}
                <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
                  {column.length}
                </span>
              </h2>
              <ul className="flex flex-col gap-2">
                {column.map(({ task, project, assignee, isOverdue }) => (
                  <li key={task.id} className="flex flex-col gap-2.5 rounded-lg bg-card p-3 ring-1 ring-border">
                    <div className="space-y-0.5">
                      <p className="text-sm leading-snug font-medium">{task.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{project.name}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <PriorityLabel priority={task.priority} />
                      <DueLabel due={task.dueDate} today={today} isOverdue={isOverdue} done={task.status === "done"} />
                      <AssigneeAvatar member={assignee} className="ml-auto size-6 text-[0.625rem]" />
                    </div>
                  </li>
                ))}
                {column.length === 0 && (
                  <li className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                    No tasks
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
