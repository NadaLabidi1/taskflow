"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { FormMessage } from "@/components/forms/form-field";
import { NativeSelect } from "@/components/forms/native-select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteTask, updateTaskStatus } from "@/features/tasks/actions";
import { TaskFormDialog, type ProjectOption } from "@/features/tasks/components/task-form-dialog";
import { TASK_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { TASK_STATUSES, type Member, type Task, type TaskStatus } from "@/types/domain";

/**
 * TASK-04: change status in one step. Optimistic: the select shows the new
 * value at once and snaps back with a message if the server refuses.
 */
export function TaskStatusSelect({
  task,
  id = "task-status-quick",
  compact = false,
}: {
  task: Task;
  id?: string;
  /** In a list row: no visible label (screen readers still get one), smaller. */
  compact?: boolean;
}) {
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className={cn("grid gap-1.5", compact && "relative z-10")}>
      <label htmlFor={id} className={compact ? "sr-only" : "text-xs text-muted-foreground"}>
        {compact ? `Status of “${task.title}”` : "Status"}
      </label>
      <NativeSelect
        id={id}
        value={status}
        disabled={pending}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => {
          const next = event.target.value as TaskStatus;
          const previous = status;
          setStatus(next);
          setError(null);
          startTransition(async () => {
            const result = await updateTaskStatus(task.id, next);
            if (!result.ok) {
              setStatus(previous);
              setError(result.error);
            }
          });
        }}
        className={compact ? "w-full [&_select]:h-7 [&_select]:text-xs" : "w-full max-w-44"}
      >
        {TASK_STATUSES.map((value) => (
          <option key={value} value={value}>
            {TASK_STATUS_LABELS[value]}
          </option>
        ))}
      </NativeSelect>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Edit and (when allowed) delete, for the task page header. */
export function TaskActions({
  task,
  projects,
  members,
  canDelete,
  returnTo,
}: {
  task: Task;
  projects: ProjectOption[];
  members: Member[];
  canDelete: boolean;
  /** Where to go after deleting. */
  returnTo: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <TaskFormDialog
          task={task}
          projects={projects}
          members={members}
          trigger={
            <Button variant="outline">
              <Pencil aria-hidden />
              Edit
            </Button>
          }
        />
        {canDelete && (
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button variant="destructive">
                  <Trash2 aria-hidden />
                  Delete
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete “{task.title}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  The task and its comments will be permanently deleted. This can&apos;t be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={deleting}
                  onClick={() =>
                    startDelete(async () => {
                      setError(null);
                      const result = await deleteTask(task.id, returnTo);
                      if (result && !result.ok) setError(result.error);
                    })
                  }
                >
                  {deleting ? "Deleting…" : "Delete task"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </div>
  );
}
