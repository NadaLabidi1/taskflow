import * as z from "zod";

import { PROJECT_COLORS, PROJECT_STATUSES } from "@/types/domain";

// One schema for the project form, used twice: by React Hook Form in the
// browser (instant feedback) and by the Server Action (the real check,
// because a Server Action can be called with any payload).
//
// Form values are strings, because that's what inputs hold; "" means "not set".
// toProjectColumns() turns them into what the database stores.

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, { error: `${label} must be at most ${max} characters.` });

/** "" or a real calendar date. <input type="date"> gives "YYYY-MM-DD". */
const optionalDate = z.union([z.literal(""), z.iso.date({ error: "Enter a valid date." })]);

export const projectFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Give the project a name." }) // PROJ-02
      .max(120, { error: "Use at most 120 characters." }),
    clientName: optionalText(120, "Client name"),
    description: optionalText(5000, "Description"),
    status: z.enum(PROJECT_STATUSES, { error: "Choose a status." }),
    startDate: optionalDate,
    dueDate: optionalDate,
    ownerId: z.union([z.literal(""), z.uuid({ error: "Choose an owner from the team." })]),
    color: z.union([z.literal(""), z.enum(PROJECT_COLORS)]),
  })
  // PROJ-03. "YYYY-MM-DD" strings compare correctly as text.
  .refine((v) => !v.startDate || !v.dueDate || v.dueDate >= v.startDate, {
    error: "The due date can't be before the start date.",
    path: ["dueDate"],
  });

export type ProjectFormValues = z.input<typeof projectFormSchema>;

export const EMPTY_PROJECT_FORM: ProjectFormValues = {
  name: "",
  clientName: "",
  description: "",
  status: "planning",
  startDate: "",
  dueDate: "",
  ownerId: "",
  color: "",
};

/** Parsed form values → the project columns a client may write. */
export function toProjectColumns(values: z.output<typeof projectFormSchema>) {
  const orNull = <T extends string>(value: T) => (value === "" ? null : (value as Exclude<T, "">));
  return {
    name: values.name,
    client_name: orNull(values.clientName),
    description: orNull(values.description),
    status: values.status,
    start_date: orNull(values.startDate),
    due_date: orNull(values.dueDate),
    owner_id: orNull(values.ownerId),
    color: orNull(values.color),
  };
}

/** Uniform result for every mutation, so forms handle errors one way. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Partial<Record<string, string[]>> };
