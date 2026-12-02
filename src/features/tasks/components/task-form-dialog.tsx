"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { FormMessage } from "@/components/forms/form-field";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createTask, updateTask } from "@/features/tasks/actions";
import { emptyTaskForm, taskFormSchema, type TaskFormValues } from "@/features/tasks/schemas";
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { TASK_PRIORITIES, TASK_STATUSES, type Member, type Project, type Task } from "@/types/domain";

/** The projects a task can be filed under, as {id, name}. */
export type ProjectOption = Pick<Project, "id" | "name">;

function toFormValues(task: Task): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? "",
    projectId: task.projectId,
    status: task.status,
    priority: task.priority,
    assigneeId: task.assigneeId ?? "",
    dueDate: task.dueDate ?? "",
  };
}

function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type TaskFormDialogProps = {
  /** Omit to create a task. */
  task?: Task;
  projects: ProjectOption[];
  members: Member[];
  /** Pre-selects the project (e.g. "Add task" on a project page). */
  defaultProjectId?: string;
  /** Pre-selects the status (e.g. "Add task" on a board column, M10). */
  defaultStatus?: Task["status"];
  trigger: React.ReactElement;
};

/**
 * Create or edit a task (PRD §9.6). Assignees are limited to workspace
 * members (TEAM-03): the list only offers them, and the database refuses
 * anyone else.
 */
export function TaskFormDialog({ task, projects, members, defaultProjectId, defaultStatus, trigger }: TaskFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const isEdit = task !== undefined;
  const initialValues = (): TaskFormValues =>
    task
      ? toFormValues(task)
      : { ...emptyTaskForm(defaultProjectId ?? (projects.length === 1 ? projects[0].id : "")), status: defaultStatus ?? "todo" };

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: initialValues(),
    mode: "onTouched",
  });
  const { errors } = form.formState;
  const a11y = (name: keyof TaskFormValues) => ({
    id: `task-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `task-${name}-error` : undefined,
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startSaving(async () => {
      const result = isEdit ? await updateTask(task.id, values) : await createTask(values);
      if (!result.ok) {
        for (const [name, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (messages?.[0]) form.setError(name as keyof TaskFormValues, { message: messages[0] });
        }
        setFormError(result.error);
        return;
      }
      // The action already refreshed the page's data: the new or edited task
      // simply appears in the list behind the dialog.
      setOpen(false);
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        setOpen(next);
        if (next) {
          form.reset(initialValues());
          setFormError(null);
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Changes are recorded in the project's activity." : "A title and a project are all you need."}
          </DialogDescription>
        </DialogHeader>

        {projects.length === 0 ? (
          <FormMessage tone="error">Create a project first: every task belongs to a project.</FormMessage>
        ) : (
          <form onSubmit={onSubmit} noValidate className="grid gap-4">
            {formError && <FormMessage tone="error">{formError}</FormMessage>}

            <Field id="task-title" label="Title" error={errors.title?.message}>
              <Input {...form.register("title")} {...a11y("title")} autoFocus className="h-9" maxLength={200} />
            </Field>

            <Field id="task-description" label="Description" error={errors.description?.message}>
              <Textarea {...form.register("description")} {...a11y("description")} rows={3} placeholder="Details, links, acceptance criteria…" />
            </Field>

            <Field id="task-projectId" label="Project" error={errors.projectId?.message}>
              <NativeSelect {...form.register("projectId")} {...a11y("projectId")}>
                <option value="" disabled>
                  Choose a project
                </option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="task-status" label="Status" error={errors.status?.message}>
                <NativeSelect {...form.register("status")} {...a11y("status")}>
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {TASK_STATUS_LABELS[status]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="task-priority" label="Priority" error={errors.priority?.message}>
                <NativeSelect {...form.register("priority")} {...a11y("priority")}>
                  {TASK_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {TASK_PRIORITY_LABELS[priority]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="task-assigneeId" label="Assignee" error={errors.assigneeId?.message}>
                <NativeSelect {...form.register("assigneeId")} {...a11y("assigneeId")}>
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="task-dueDate" label="Due date" error={errors.dueDate?.message}>
                <Input type="date" {...form.register("dueDate")} {...a11y("dueDate")} className="h-9" />
              </Field>
            </div>

            <DialogFooter showCloseButton>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : isEdit ? "Save changes" : "Create task"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
