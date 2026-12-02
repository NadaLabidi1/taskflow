"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { GripVertical, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useOptimistic, useState, useTransition } from "react";

import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { updateTaskStatus } from "@/features/tasks/actions";
import { groupByStatus, moveTask, statusFromDropTarget } from "@/features/tasks/board";
import { TaskFormDialog, type ProjectOption } from "@/features/tasks/components/task-form-dialog";
import { AssigneeAvatar, DueLabel, PriorityLabel } from "@/features/tasks/components/task-meta";
import type { TaskRow } from "@/features/tasks/rows";
import { TASK_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { TASK_STATUSES, type CalendarDate, type Member, type TaskStatus } from "@/types/domain";

// The Kanban board (PRD §9.7).
//   KAN-01  every task sits in its status column
//   KAN-02  dragging to another column changes the status…
//   KAN-03  …and it persists (Server Action → database; refresh keeps it)
//   KAN-04  a "Status" select on every card does the same without dragging
//           (keyboard dragging also works: focus the handle, Space,
//           Left/Right to change column, Space to drop)
//   KAN-05  empty columns still accept drops and say "No tasks"
//   KAN-06  columns scroll sideways on small screens; touch drags start
//           after a short press so swiping still scrolls
// Moves are optimistic: the card moves at once, and moves back with a message
// if the server refuses.

const COLUMN_DOT: Record<TaskStatus, string> = {
  todo: "bg-chart-seq-1",
  in_progress: "bg-chart-seq-2",
  in_review: "bg-chart-seq-3",
  done: "bg-muted-foreground",
};

/**
 * Keyboard dragging, one column per arrow press. dnd-kit's default moves the
 * card 25 px per press, which takes ~10 presses to cross a column. Left/Right
 * jump to the neighbouring column's top; other keys do nothing.
 */
const columnKeyboardCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  const step = event.code === "ArrowRight" ? 1 : event.code === "ArrowLeft" ? -1 : 0;
  const { droppableRects, collisionRect, over } = context;
  if (step === 0 || !collisionRect) return undefined;
  event.preventDefault();

  // Where we are: the column under the card, or the nearest one by position.
  const centreX = collisionRect.left + collisionRect.width / 2;
  const current =
    statusFromDropTarget(over?.id) ??
    TASK_STATUSES.reduce((best, status) => {
      const rect = droppableRects.get(status);
      const bestRect = droppableRects.get(best);
      if (!rect || !bestRect) return best;
      return Math.abs(rect.left + rect.width / 2 - centreX) < Math.abs(bestRect.left + bestRect.width / 2 - centreX)
        ? status
        : best;
    }, TASK_STATUSES[0]);

  const index = Math.min(TASK_STATUSES.length - 1, Math.max(0, TASK_STATUSES.indexOf(current) + step));
  const target = droppableRects.get(TASK_STATUSES[index]);
  if (!target) return undefined;
  return { x: target.left + (target.width - collisionRect.width) / 2, y: target.top + 40 };
};

type BoardProps = {
  rows: TaskRow[];
  today: CalendarDate;
  /** For "Add task" in a column header; omit to hide it. */
  projects?: ProjectOption[];
  members?: Member[];
  /** Pre-select this project when adding from a column. */
  defaultProjectId?: string;
};

/** The card's visible content, shared by the card and its drag preview. */
function CardContent({ row, today }: { row: TaskRow; today: CalendarDate }) {
  const { task, project, assignee, isOverdue } = row;
  return (
    <>
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm leading-snug font-medium">{task.title}</p>
        <p className="truncate text-xs text-muted-foreground">{project.name}</p>
      </div>
      <div className="flex items-center gap-3">
        <PriorityLabel priority={task.priority} />
        <DueLabel due={task.dueDate} today={today} isOverdue={isOverdue} done={task.status === "done"} />
        <AssigneeAvatar member={assignee} className="ml-auto size-6 text-[0.625rem]" />
      </div>
    </>
  );
}

function BoardCard({
  row,
  today,
  onMove,
}: {
  row: TaskRow;
  today: CalendarDate;
  onMove: (taskId: string, status: TaskStatus) => void;
}) {
  const { task, project, assignee, isOverdue } = row;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({ id: task.id });
  const selectId = `card-status-${task.id}`;

  return (
    <li
      ref={setNodeRef}
      className={cn(
        "relative flex flex-col gap-2.5 rounded-lg bg-card p-3 ring-1 ring-border transition-shadow hover:ring-foreground/20",
        // The original stays in place, faded, while its copy follows the pointer.
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-1.5">
        {/* The drag handle: the only part that starts a drag, so clicking the
            card still opens the task. Keyboard: Space to lift, arrows, Space. */}
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...listeners}
          {...attributes}
          aria-label={`Move “${task.title}”`}
          className="relative z-10 -ml-1 inline-flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing pointer-coarse:size-9"
        >
          <GripVertical aria-hidden className="size-4" />
        </button>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm leading-snug font-medium">
            {/* Stretched link: the whole card opens the task page. */}
            <Link
              href={`/tasks/${task.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
            >
              {task.title}
            </Link>
          </p>
          <p className="truncate text-xs text-muted-foreground">{project.name}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <PriorityLabel priority={task.priority} />
        <DueLabel due={task.dueDate} today={today} isOverdue={isOverdue} done={task.status === "done"} />
        <AssigneeAvatar member={assignee} className="ml-auto size-6 text-[0.625rem]" />
      </div>
      {/* KAN-04: the no-drag way, also the easiest on phones. Above the
          stretched link (z-10) so it stays usable. */}
      <div className="relative z-10">
        <label htmlFor={selectId} className="sr-only">
          Status of “{task.title}”
        </label>
        <NativeSelect
          id={selectId}
          value={task.status}
          onChange={(event) => onMove(task.id, event.target.value as TaskStatus)}
          className="[&_select]:h-7 [&_select]:text-xs"
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {TASK_STATUS_LABELS[status]}
            </option>
          ))}
        </NativeSelect>
      </div>
    </li>
  );
}

function BoardColumn({
  status,
  rows,
  today,
  onMove,
  addButton,
}: {
  status: TaskStatus;
  rows: TaskRow[];
  today: CalendarDate;
  onMove: (taskId: string, status: TaskStatus) => void;
  addButton?: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`col-${status}`}
      className={cn(
        "flex flex-col gap-2 rounded-xl bg-muted/60 p-2 transition-colors",
        isOver && "bg-primary/10 ring-2 ring-primary/40",
      )}
    >
      <div className="flex items-center gap-2 px-1.5 py-1">
        <h2 id={`col-${status}`} className="flex items-center gap-2 text-sm font-medium">
          <span aria-hidden className={cn("size-2 rounded-full", COLUMN_DOT[status])} />
          {TASK_STATUS_LABELS[status]}
        </h2>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {rows.length}
          <span className="sr-only"> {rows.length === 1 ? "task" : "tasks"}</span>
        </span>
        {addButton}
      </div>
      <ul className="flex min-h-24 flex-col gap-2">
        {rows.map((row) => (
          <BoardCard key={row.task.id} row={row} today={today} onMove={onMove} />
        ))}
        {rows.length === 0 && (
          <li className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">No tasks</li>
        )}
      </ul>
    </section>
  );
}

export function TaskBoard({ rows, today, projects, members, defaultProjectId }: BoardProps) {
  const [board, applyMove] = useOptimistic(rows, (state: TaskRow[], move: { taskId: string; status: TaskStatus }) =>
    moveTask(state, move.taskId, move.status),
  );
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Stable id for dnd-kit's ARIA attributes: avoids a server/client mismatch.
  const dndId = useId();

  const sensors = useSensors(
    // A few pixels of movement before a drag: a plain click stays a click.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Touch: press and hold briefly, so a swipe still scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeyboardCoordinates }),
  );

  const titleOf = (id: string | number) => board.find((r) => r.task.id === id)?.task.title ?? "Task";
  const columnName = (id: string | number | undefined) => {
    const status = statusFromDropTarget(id);
    return status ? TASK_STATUS_LABELS[status] : "no column";
  };

  // Spoken by screen readers during a drag (dnd-kit's live region).
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up “${titleOf(active.id)}”.`,
    onDragOver: ({ active, over }) =>
      over ? `“${titleOf(active.id)}” is over ${columnName(over.id)}.` : `“${titleOf(active.id)}” is not over a column.`,
    onDragEnd: ({ active, over }) =>
      over ? `“${titleOf(active.id)}” moved to ${columnName(over.id)}.` : `“${titleOf(active.id)}” was put back.`,
    onDragCancel: ({ active }) => `Moving “${titleOf(active.id)}” was cancelled.`,
  };

  function move(taskId: string, status: TaskStatus) {
    const current = board.find((r) => r.task.id === taskId)?.task.status;
    if (!current || current === status) return;
    setError(null);
    startTransition(async () => {
      applyMove({ taskId, status });
      const result = await updateTaskStatus(taskId, status);
      // On failure the optimistic move simply ends: the card goes back.
      if (!result.ok) setError(`Couldn't move “${titleOf(taskId)}”: ${result.error}`);
    });
  }

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const status = statusFromDropTarget(event.over?.id);
    if (status) move(String(event.active.id), status);
  }

  const columns = groupByStatus(board);
  const activeRow = activeId ? board.find((r) => r.task.id === activeId) : undefined;
  const canAdd = projects !== undefined && members !== undefined;

  return (
    <div className="space-y-3">
      <div aria-live="polite">
        {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      </div>
      <DndContext
        id={dndId}
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "Press Space to pick up the task. Use the left and right arrow keys to move it between columns, then press Space to drop it, or Escape to cancel. You can also use the task's Status menu.",
          },
        }}
      >
        <div className="-mx-4 overflow-x-auto px-4 pb-2 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
          <div className="grid min-w-[56rem] grid-cols-4 gap-4">
            {TASK_STATUSES.map((status) => (
              <BoardColumn
                key={status}
                status={status}
                rows={columns[status]}
                today={today}
                onMove={move}
                addButton={
                  canAdd ? (
                    <TaskFormDialog
                      projects={projects}
                      members={members}
                      defaultProjectId={defaultProjectId}
                      defaultStatus={status}
                      trigger={
                        <Button variant="ghost" size="icon-xs" aria-label={`Add a task to ${TASK_STATUS_LABELS[status]}`}>
                          <Plus aria-hidden />
                        </Button>
                      }
                    />
                  ) : undefined
                }
              />
            ))}
          </div>
        </div>
        {/* The copy under the pointer while dragging. */}
        <DragOverlay>
          {activeRow ? (
            <div className="flex w-64 cursor-grabbing flex-col gap-2.5 rounded-lg bg-card p-3 shadow-lg ring-1 ring-border">
              <CardContent row={activeRow} today={today} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
