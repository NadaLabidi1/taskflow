import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import { TaskStatusSelect } from "@/features/tasks/components/task-controls";
import { AssigneeAvatar, DueLabel, PriorityLabel } from "@/features/tasks/components/task-meta";
import type { TaskRow } from "@/features/tasks/rows";
import { TASK_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { CalendarDate, TaskStatus } from "@/types/domain";

const GROUP_ORDER: TaskStatus[] = ["in_progress", "in_review", "todo", "done"];

/**
 * Tasks grouped by status — a table on wide screens, stacked rows on phones.
 * Inside a project page the project column is redundant, so it can be hidden.
 * On My Tasks the assignee is always you, so that slot becomes a status
 * select (MYTASK-02).
 */
export function TaskList({
  rows,
  today,
  showProject = true,
  statusControl = false,
}: {
  rows: TaskRow[];
  today: CalendarDate;
  showProject?: boolean;
  statusControl?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {GROUP_ORDER.map((status) => {
        const group = rows.filter((r) => r.task.status === status);
        if (group.length === 0) return null;
        return (
          <section key={status} aria-labelledby={`group-${status}`}>
            <h2 id={`group-${status}`} className="mb-2 flex items-center gap-2 text-sm font-medium">
              {TASK_STATUS_LABELS[status]}
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {group.length}
              </span>
            </h2>
            <Card className="gap-0 py-0">
              <ul className="divide-y">
                {group.map(({ task, project, assignee, isOverdue }) => {
                  const done = task.status === "done";
                  return (
                    <li
                      key={task.id}
                      className={cn(
                        "relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/40",
                        showProject
                          ? statusControl
                            ? "md:grid-cols-[minmax(0,1fr)_11rem_6rem_7.5rem_8.5rem]"
                            : "md:grid-cols-[minmax(0,1fr)_11rem_6rem_7.5rem_1.75rem]"
                          : "md:grid-cols-[minmax(0,1fr)_6rem_7.5rem_1.75rem]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {done && <CheckCircle2 aria-label="Done" className="size-4 shrink-0 text-primary" />}
                        {/* Stretched link: the whole row opens the task (one announced link). */}
                        <Link
                          href={`/tasks/${task.id}`}
                          className={cn(
                            "truncate text-sm outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring/50",
                            done && "text-muted-foreground line-through decoration-muted-foreground/50",
                          )}
                        >
                          {task.title}
                        </Link>
                      </div>
                      {showProject && (
                        <span className="hidden truncate text-xs text-muted-foreground md:block">{project.name}</span>
                      )}
                      <span className="hidden md:block">
                        <PriorityLabel priority={task.priority} />
                      </span>
                      <span className="hidden text-right md:block">
                        <DueLabel due={task.dueDate} today={today} isOverdue={isOverdue} done={done} />
                      </span>
                      {statusControl ? (
                        <div className="row-span-2 w-32 md:row-span-1 md:w-auto">
                          {/* Keyed by status: a change from elsewhere resets the select. */}
                          <TaskStatusSelect key={task.status} task={task} id={`status-${task.id}`} compact />
                        </div>
                      ) : (
                        <AssigneeAvatar member={assignee} className="row-span-2 md:row-span-1" />
                      )}
                      {/* Phone: a second line under the title. */}
                      <div className="flex min-w-0 items-center gap-2 md:hidden">
                        {showProject && <span className="truncate text-xs text-muted-foreground">{project.name}</span>}
                        <PriorityLabel priority={task.priority} />
                        <DueLabel due={task.dueDate} today={today} isOverdue={isOverdue} done={done} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </section>
        );
      })}
    </div>
  );
}
