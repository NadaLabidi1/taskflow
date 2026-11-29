import * as z from "zod";

// Validation for the auth forms. The server actions parse every submission
// with these (never trust the browser); the same rules show up client-side
// as HTML attributes (required, type="email", minLength) for instant feedback.

/** Matches Supabase Auth's minimum, raised to a sensible floor for a SaaS app. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72; // bcrypt ignores bytes past 72

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address." }));

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters.` })
  .max(PASSWORD_MAX_LENGTH, { error: `Use at most ${PASSWORD_MAX_LENGTH} characters.` })
  .regex(/[A-Za-z]/, { error: "Include at least one letter." })
  .regex(/[0-9]/, { error: "Include at least one number." });

export const loginSchema = z.object({
  email,
  // No strength rules on login: just "something was typed".
  password: z.string().min(1, { error: "Enter your password." }),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: "Enter your name (at least 2 characters)." })
    .max(100, { error: "Use at most 100 characters." }),
  email,
  password: newPassword,
  // Sent by the browser; the database falls back to UTC if it isn't a real zone.
  timeZone: z.string().trim().max(64).optional().catch(undefined),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    error: "The passwords don't match.",
    path: ["confirmPassword"],
  });

export const workspaceNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Give your workspace a name." })
    .max(80, { error: "Use at most 80 characters." }),
});

/** What every auth form action returns to its form. */
export type FormState = {
  /** Field-level messages, keyed by input name. */
  fieldErrors?: Partial<Record<string, string[]>>;
  /** A message for the whole form (e.g. wrong password). */
  error?: string;
  /** A success message that replaces the form (e.g. "check your email"). */
  success?: string;
  /** Submitted values to refill the form after an error (never passwords). */
  values?: Record<string, string>;
} | null;

/** Reads named string fields from FormData (files and missing fields become ""). */
export function formValues<K extends string>(formData: FormData, keys: readonly K[]): Record<K, string> {
  return Object.fromEntries(
    keys.map((key) => {
      const value = formData.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  ) as Record<K, string>;
}
