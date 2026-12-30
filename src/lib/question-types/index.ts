import type { ZodType } from "zod";
import { multipleChoice, singleChoice } from "./choice";

/** Checks the content of a question together with its solution. */
export type QuestionType = ZodType<{ content: unknown; solution: unknown }>;

/** Every type a question can have. The names are saved in the database: never rename one. */
export const questionTypes: Partial<Record<string, QuestionType>> = {
  "single-choice": singleChoice,
  "multiple-choice": multipleChoice,
};
