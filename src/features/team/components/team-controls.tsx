"use client";

import { Check, Copy, Link2, Trash2, UserPlus, UserX } from "lucide-react";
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
import { changeMemberRole, inviteMember, removeMember, revokeInvitation } from "@/features/team/actions";
import type { PendingInvitation } from "@/features/team/queries";
import { formatTimeAgo } from "@/lib/dates";
import { WORKSPACE_ROLE_LABELS } from "@/lib/labels";
import type { Member } from "@/types/domain";

/** The full invite URL for a path, built from where the app is running. */
function absolute(path: string) {
  return typeof window === "undefined" ? path : new URL(path, window.location.origin).toString();
}

/** A read-only field with the link and a Copy button that confirms itself. */
function CopyLink({ path, label }: { path: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const url = absolute(path);
  return (
    <div className="flex gap-2">
      <Input readOnly value={url} aria-label={label} className="h-8 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </Button>
    </div>
  );
}

/** Owners/admins: invite by email, then share the link (no email sending in the MVP). */
export function InviteMemberDialog() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    setFieldError(null);
    startTransition(async () => {
      const result = await inviteMember({ email: data.get("email"), role: data.get("role") });
      if (!result.ok) {
        setFieldError(result.fieldErrors?.email?.[0] ?? null);
        setError(result.fieldErrors ? null : result.error);
        return;
      }
      setLink(result.data.path);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (next) {
          setLink(null);
          setError(null);
          setFieldError(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button>
            <UserPlus aria-hidden />
            Invite member
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite a team member</DialogTitle>
          <DialogDescription>
            You&apos;ll get a link to send them. It works once, for this email address only, for 7 days.
          </DialogDescription>
        </DialogHeader>

        {link ? (
          <div className="grid gap-3">
            <FormMessage tone="success">Invitation created. Send this link to them:</FormMessage>
            <CopyLink path={link} label="Invitation link" />
            <DialogFooter showCloseButton />
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4">
            {error && <FormMessage tone="error">{error}</FormMessage>}
            <div className="grid gap-1.5">
              <label htmlFor="invite-email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="invite-email"
                name="email"
                type="email"
                autoComplete="off"
                required
                autoFocus
                className="h-9"
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? "invite-email-error" : undefined}
              />
              {fieldError && (
                <p id="invite-email-error" className="text-xs text-destructive">
                  {fieldError}
                </p>
              )}
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="invite-role" className="text-sm font-medium">
                Role
              </label>
              <NativeSelect id="invite-role" name="role" defaultValue="member">
                <option value="member">Member: works on tasks and comments</option>
                <option value="admin">Admin: also manages projects and the team</option>
              </NativeSelect>
            </div>
            <DialogFooter showCloseButton>
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create invitation"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Role select + Remove, shown to owners/admins on rows they may change. */
export function MemberControls({ member }: { member: Member }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <label htmlFor={`role-${member.id}`} className="sr-only">
          Role of {member.name}
        </label>
        <NativeSelect
          id={`role-${member.id}`}
          value={member.role}
          disabled={pending}
          onChange={(event) => run(() => changeMemberRole(member.id, event.target.value))}
          className="w-28 [&_select]:h-8 [&_select]:text-xs"
        >
          <option value="member">{WORKSPACE_ROLE_LABELS.member}</option>
          <option value="admin">{WORKSPACE_ROLE_LABELS.admin}</option>
        </NativeSelect>
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button variant="ghost" size="icon-sm" aria-label={`Remove ${member.name}`} disabled={pending}>
                <UserX aria-hidden />
              </Button>
            }
          />
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {member.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                They lose access to this workspace. Their tasks stay and become unassigned. You can invite them again
                later.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => run(() => removeMember(member.id))}>
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Open invitations: who, which role, the link again, and revoke. */
export function PendingInvitations({ invitations }: { invitations: PendingInvitation[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const now = new Date();

  return (
    <div className="space-y-2">
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <ul className="divide-y rounded-xl bg-card ring-1 ring-border">
        {invitations.map((invitation) => (
          <li key={invitation.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,22rem)_auto] sm:items-center">
            <div className="min-w-0">
              <p className="flex items-center gap-2 truncate text-sm font-medium">
                <Link2 aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                {invitation.email}
              </p>
              <p className="text-xs text-muted-foreground">
                {WORKSPACE_ROLE_LABELS[invitation.role]} ·{" "}
                {invitation.isExpired ? (
                  <span className="text-destructive">expired</span>
                ) : (
                  `expires ${formatTimeAgo(invitation.expiresAt, now)}`
                )}
              </p>
            </div>
            <CopyLink path={invitation.path} label={`Invitation link for ${invitation.email}`} />
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  const result = await revokeInvitation(invitation.id);
                  if (!result.ok) setError(result.error);
                })
              }
            >
              <Trash2 aria-hidden />
              Revoke
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
