"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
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
import { createProject, updateProject } from "@/features/projects/actions";
import { EMPTY_PROJECT_FORM, projectFormSchema, type ProjectFormValues } from "@/features/projects/schemas";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { PROJECT_COLORS, PROJECT_STATUSES, type Member, type Project } from "@/types/domain";

const COLOR_LABELS: Record<(typeof PROJECT_COLORS)[number], string> = {
  blue: "Blue",
  green: "Green",
  amber: "Amber",
  rose: "Rose",
  violet: "Violet",
  slate: "Slate",
};

/** Existing project → form values (null becomes "", the inputs' "not set"). */
function toFormValues(project: Project): ProjectFormValues {
  return {
    name: project.name,
    clientName: project.clientName ?? "",
    description: project.description ?? "",
    status: project.status,
    startDate: project.startDate ?? "",
    dueDate: project.dueDate ?? "",
    ownerId: project.ownerId ?? "",
    color: project.color ?? "",
  };
}

/** Label + control + error, wired for screen readers (same pattern as FormField). */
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

type ProjectFormDialogProps = {
  /** Omit to create a new project. */
  project?: Project;
  members: Member[];
  /** The button that opens the dialog. */
  trigger: React.ReactElement;
};

/**
 * Create or edit a project in a dialog (PROJ-01, PROJ-04). React Hook Form
 * runs the shared Zod schema in the browser for instant feedback; the Server
 * Action runs it again on the server, which is the check that counts.
 */
export function ProjectFormDialog({ project, members, trigger }: ProjectFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const isEdit = project !== undefined;

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: project ? toFormValues(project) : EMPTY_PROJECT_FORM,
    mode: "onTouched",
  });
  const { errors } = form.formState;
  // aria wiring for a field: invalid flag + the id of its error message.
  const a11y = (name: keyof ProjectFormValues) => ({
    id: `project-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `project-${name}-error` : undefined,
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startSaving(async () => {
      const result = isEdit ? await updateProject(project.id, values) : await createProject(values);
      if (!result.ok) {
        // Server-side field errors land on the same fields as client-side ones.
        for (const [name, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (messages?.[0]) form.setError(name as keyof ProjectFormValues, { message: messages[0] });
        }
        setFormError(result.error);
        return;
      }
      setOpen(false);
      if (!isEdit && result.data && "id" in result.data) {
        router.push(`/projects/${result.data.id}`);
      }
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Don't lose typing by an accidental click outside while saving.
        if (saving) return;
        setOpen(next);
        if (next) {
          form.reset(project ? toFormValues(project) : EMPTY_PROJECT_FORM);
          setFormError(null);
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Changes are visible to everyone in the workspace." : "Only the name is required. You can fill in the rest later."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          {formError && <FormMessage tone="error">{formError}</FormMessage>}

          <Field id="project-name" label="Project name" error={errors.name?.message}>
            <Input {...form.register("name")} {...a11y("name")} autoFocus className="h-9" maxLength={120} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="project-clientName" label="Client" error={errors.clientName?.message}>
              <Input {...form.register("clientName")} {...a11y("clientName")} className="h-9" placeholder="Optional" />
            </Field>
            <Field id="project-status" label="Status" error={errors.status?.message}>
              <NativeSelect {...form.register("status")} {...a11y("status")}>
                {PROJECT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {PROJECT_STATUS_LABELS[status]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <Field id="project-description" label="Description" error={errors.description?.message}>
            <Textarea
              {...form.register("description")}
              {...a11y("description")}
              rows={3}
              placeholder="What is this project about?"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="project-startDate" label="Start date" error={errors.startDate?.message}>
              <Input type="date" {...form.register("startDate")} {...a11y("startDate")} className="h-9" />
            </Field>
            <Field id="project-dueDate" label="Due date" error={errors.dueDate?.message}>
              <Input type="date" {...form.register("dueDate")} {...a11y("dueDate")} className="h-9" />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="project-ownerId" label="Owner" error={errors.ownerId?.message}>
              <NativeSelect {...form.register("ownerId")} {...a11y("ownerId")}>
                <option value="">No owner</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field id="project-color" label="Colour" error={errors.color?.message}>
              <NativeSelect {...form.register("color")} {...a11y("color")}>
                <option value="">None</option>
                {PROJECT_COLORS.map((color) => (
                  <option key={color} value={color}>
                    {COLOR_LABELS[color]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <DialogFooter showCloseButton>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
