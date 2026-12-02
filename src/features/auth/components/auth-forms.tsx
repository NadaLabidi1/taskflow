"use client";

import Link from "next/link";
import { useActionState, useSyncExternalStore } from "react";

import { FormField, FormMessage } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import {
  createWorkspace,
  login,
  requestPasswordReset,
  resetPassword,
  signup,
} from "@/features/auth/actions";
import { PASSWORD_MIN_LENGTH, type FormState } from "@/features/auth/schemas";

// The auth forms. Each posts to a Server Action through useActionState, so
// they work before JavaScript loads (progressive enhancement) and show the
// server's validation messages next to the right field. HTML attributes
// (required, type, minLength) give instant feedback; the server re-checks
// everything regardless.

function SubmitButton({ pending, children, pendingLabel }: {
  pending: boolean;
  children: React.ReactNode;
  pendingLabel: string;
}) {
  return (
    <Button type="submit" size="lg" disabled={pending} aria-disabled={pending} className="w-full pointer-coarse:h-11">
      {pending ? pendingLabel : children}
    </Button>
  );
}

const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`;

/**
 * `notice` (from ?error=) streams in from the server as a slot, so the form
 * itself renders at once and is never swapped out: what someone has already
 * typed stays put.
 */
export function LoginForm({ notice }: { notice?: React.ReactNode }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, null);
  const next = useNextParam();

  return (
    <form action={action} className="grid gap-4">
      {!state && notice}
      {state?.error && <FormMessage tone="error">{state.error}</FormMessage>}
      {next && <input type="hidden" name="next" value={next} />}
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <div className="grid gap-1.5">
        <FormField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          errors={state?.fieldErrors?.password}
        />
        <Link href="/forgot-password" className="justify-self-end text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Forgot your password?
        </Link>
      </div>
      <SubmitButton pending={pending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}

// The browser's timezone, read without a hydration mismatch: the server
// renders "" and the client fills in the real value.
const noop = () => () => {};
function useBrowserTimeZone() {
  return useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "");
}

// Where to go afterwards (?next=, e.g. an invitation link), read the same way
// from the address bar. Not streamed from the server: a form submitted before
// a streamed field arrived would silently lose it. The server action checks
// the value against open redirects (safeNextPath).
function useNextParam() {
  return useSyncExternalStore(noop, () => new URLSearchParams(window.location.search).get("next") ?? "", () => "");
}

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, null);
  const timeZone = useBrowserTimeZone();
  const next = useNextParam();

  if (state?.success) return <FormMessage tone="success">{state.success}</FormMessage>;

  return (
    <form action={action} className="grid gap-4">
      {state?.error && <FormMessage tone="error">{state.error}</FormMessage>}
      <input type="hidden" name="timeZone" value={timeZone} />
      {next && <input type="hidden" name="next" value={next} />}
      <FormField
        name="fullName"
        label="Full name"
        autoComplete="name"
        required
        minLength={2}
        maxLength={100}
        defaultValue={state?.values?.fullName}
        errors={state?.fieldErrors?.fullName}
      />
      <FormField
        name="email"
        label="Work email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        hint={PASSWORD_HINT}
        errors={state?.fieldErrors?.password}
      />
      <SubmitButton pending={pending} pendingLabel="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, null);

  if (state?.success) return <FormMessage tone="success">{state.success}</FormMessage>;

  return (
    <form action={action} className="grid gap-4">
      {state?.error && <FormMessage tone="error">{state.error}</FormMessage>}
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <SubmitButton pending={pending} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, null);

  return (
    <form action={action} className="grid gap-4">
      {state?.error && <FormMessage tone="error">{state.error}</FormMessage>}
      <FormField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        hint={PASSWORD_HINT}
        errors={state?.fieldErrors?.password}
      />
      <FormField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.confirmPassword}
      />
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}

export function CreateWorkspaceForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createWorkspace, null);

  return (
    <form action={action} className="grid gap-4">
      {state?.error && <FormMessage tone="error">{state.error}</FormMessage>}
      <FormField
        name="name"
        label="Workspace name"
        required
        maxLength={80}
        defaultValue={state?.values?.name}
        hint="Usually your agency or team name. You can change it later."
        errors={state?.fieldErrors?.name}
      />
      <SubmitButton pending={pending} pendingLabel="Creating workspace…">
        Create workspace
      </SubmitButton>
    </form>
  );
}
