import type { ZodType } from "zod";
import { multipleChoice, singleChoice } from "./choice";

/** What the app needs to know about a type of question. `content`, `solution` and saved
    answers come from the database, already checked, in the shape of that type. */
export interface QuestionType {
  /** Checks the content of a question together with its solution. */
  schema: ZodType<{ content: unknown; solution: unknown }>;
  /** Ids of the items to show in a random order. Each session saves its own order. */
  itemIds(content: unknown): string[];
  /** The content as the learner sees it. Items are renumbered by their place in `order`,
      because the original ids can give the solution away. */
  forLearner(content: unknown, order: string[]): unknown;
  /** Accepts an answer that uses the learner's ids and turns it into the one to save. */
  answerSchema(content: unknown, order: string[]): ZodType;
  /** A saved answer, with the learner's ids. */
  answerForLearner(answer: unknown, order: string[]): unknown;
  /** The solution, with the learner's ids. */
  solutionForLearner(solution: unknown, order: string[]): unknown;
  /** The right answer in words, one line each, for the back of a flashcard. */
  solutionTexts(content: unknown, solution: unknown): string[];
  /** From 0 (wrong) to 1 (right), or null if someone has to evaluate the answer later. */
  grade(solution: unknown, answer: unknown): number | null;
  /** Ids of the items a saved answer uses, to count how often each one is chosen. */
  chosenItems(answer: unknown): string[];
}

/** Every type a question can have. The names are saved in the database: never rename one.
    In `content`, what a translator may change is always in a `text` key. */
export const questionTypes: Partial<Record<string, QuestionType>> = {
  "single-choice": singleChoice,
  "multiple-choice": multipleChoice,
};

export function getQuestionType(name: string): QuestionType {
  const type = questionTypes[name];
  if (!type) throw new Error(`Unknown question type: ${name}`);
  return type;
}
