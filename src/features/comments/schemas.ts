import * as z from "zod";

/** COMMENT-05: no empty comments. Same limit as the database constraint. */
export const COMMENT_MAX_LENGTH = 5000;

export const commentSchema = z.object({
  taskId: z.uuid(),
  content: z
    .string()
    .trim()
    .min(1, { error: "Write something before posting." })
    .max(COMMENT_MAX_LENGTH, { error: `Use at most ${COMMENT_MAX_LENGTH.toLocaleString("en-US")} characters.` }),
});
