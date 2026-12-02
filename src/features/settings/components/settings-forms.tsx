"use client";

import { useRef, useState, useTransition } from "react";

import { FormField, FormMessage } from "@/components/forms/form-field";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/schemas";
import { changePassword, renameWorkspace, updateProfile } from "@/features/settings/actions";
import type { ActionResult } from "@/lib/action-result";

type FieldErrors = Partial<Record<string, string[]>>;

/**
 * Shared behaviour of the settings forms: submit the named fields to a
 * Server Action, show field errors or "Saved", keep what was typed on error.
 * onSubmit rather than <form action> so React doesn't clear the inputs.
 */
function useSettingsForm(action: (values: Record<string, string>) => Promise<ActionResult>, resetOnSuccess = false) {
  const [pending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(
      [...new FormData(form).entries()].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    setMessage(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await action(values);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setMessage({ tone: "error", text: result.error });
        return;
      }
      if (resetOnSuccess) form.reset();
      setMessage({ tone: "success", text: "Saved." });
    });
  }

  return { pending, fieldErrors, message, onSubmit };
}

function SaveRow({ pending, label = "Save changes" }: { pending: boolean; label?: string }) {
  return (
    <div className="flex justify-end">
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : label}
      </Button>
    </div>
  );
}

export function ProfileForm({
  fullName,
  email,
  jobTitle,
  timeZone,
  timeZones,
}: {
  fullName: string;
  email: string;
  jobTitle: string | null;
  timeZone: string;
  /** IANA zones offered in the select (computed on the server). */
  timeZones: string[];
}) {
  const { pending, fieldErrors, message, onSubmit } = useSettingsForm((v) =>
    updateProfile({ fullName: v.fullName, jobTitle: v.jobTitle, timeZone: v.timeZone }),
  );

  return (
    <Card className="px-5 py-5">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
        <FormField name="fullName" label="Name" defaultValue={fullName} autoComplete="name" required errors={fieldErrors.fullName} />
        <FormField
          name="email"
          label="Email"
          defaultValue={email}
          readOnly
          className="[&_input]:bg-muted/40"
          hint="Your sign-in address. It can't be changed here yet."
        />
        <FormField
          name="jobTitle"
          label="Job title"
          defaultValue={jobTitle ?? ""}
          placeholder="e.g. Product Designer"
          errors={fieldErrors.jobTitle}
        />
        <div className="grid gap-1.5">
          <label htmlFor="field-timeZone" className="text-sm font-medium">
            Time zone
          </label>
          <NativeSelect
            id="field-timeZone"
            name="timeZone"
            defaultValue={timeZone}
            aria-describedby="field-timeZone-hint"
            aria-invalid={fieldErrors.timeZone ? true : undefined}
          >
            {timeZones.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replaceAll("_", " ")}
              </option>
            ))}
          </NativeSelect>
          <p id="field-timeZone-hint" className="text-xs text-muted-foreground">
            Decides when a deadline counts as &ldquo;today&rdquo; or overdue for you.
          </p>
        </div>
        <SaveRow pending={pending} />
      </form>
    </Card>
  );
}

export function WorkspaceForm({ name, canEdit }: { name: string; canEdit: boolean }) {
  const { pending, fieldErrors, message, onSubmit } = useSettingsForm((v) => renameWorkspace({ name: v.name }));

  return (
    <Card className="px-5 py-5">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
        <FormField
          name="name"
          label="Workspace name"
          defaultValue={name}
          required
          maxLength={80}
          readOnly={!canEdit}
          className={canEdit ? undefined : "[&_input]:bg-muted/40"}
          hint={canEdit ? "Shown to everyone in the workspace." : "Only owners and admins can rename the workspace."}
          errors={fieldErrors.name}
        />
        {canEdit && <SaveRow pending={pending} />}
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const { pending, fieldErrors, message, onSubmit } = useSettingsForm(
    (v) => changePassword({ password: v.password, confirmPassword: v.confirmPassword }),
    true,
  );

  return (
    <Card className="px-5 py-5">
      <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-4">
        {message && (
          <FormMessage tone={message.tone}>{message.tone === "success" ? "Password changed." : message.text}</FormMessage>
        )}
        <FormField
          name="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          hint={`At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`}
          errors={fieldErrors.password}
        />
        <FormField
          name="confirmPassword"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          errors={fieldErrors.confirmPassword}
        />
        <SaveRow pending={pending} label="Change password" />
      </form>
    </Card>
  );
}
