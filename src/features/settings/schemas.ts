import * as z from "zod";

/** True if the runtime knows this IANA time zone ("Europe/Paris"). The database checks too. */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: "Enter your name (at least 2 characters)." })
    .max(100, { error: "Use at most 100 characters." }),
  jobTitle: z.string().trim().max(80, { error: "Use at most 80 characters." }),
  timeZone: z.string().refine(isValidTimeZone, { error: "Choose a time zone from the list." }),
});

export type ProfileValues = z.input<typeof profileSchema>;
