import { z } from "zod";

/** Saved in the database: never rename one. */
export const REPORT_REASONS = [
  "ambiguous_question",
  "wrong_solution",
  "wrong_explanation",
  "outdated",
  "typo_or_translation",
] as const;

export const REPORT_STATUSES = ["open", "in_review", "closed"] as const;

export const MAX_REPORT_DETAILS = 2000;

export const questionReport = z.strictObject({
  reason: z.enum(REPORT_REASONS),
  /** What the learner thinks is right, in the same shape as an answer to that question. */
  proposedAnswer: z.unknown().optional(),
  details: z
    .string()
    .trim()
    .max(MAX_REPORT_DETAILS)
    // Postgres cannot store it in a text column.
    .refine(text => !text.includes("\0"))
    .default(""),
  /** Whether the learner wants to know when the report has been evaluated. */
  notify: z.boolean(),
});

export type QuestionReport = z.infer<typeof questionReport>;
