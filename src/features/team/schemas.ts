import * as z from "zod";

/** Roles that can be given through the UI. Ownership is never handed out. */
export const ASSIGNABLE_ROLES = ["member", "admin"] as const;

export const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address." })),
  role: z.enum(ASSIGNABLE_ROLES, { error: "Choose a role." }),
});

export type InviteValues = z.input<typeof inviteSchema>;
