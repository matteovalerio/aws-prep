import type { ComponentType } from "react";
import { ChoiceReview } from "./ChoiceReview";

export interface ReviewProps {
  /** Its shape depends on the question type, like that of `answer` and `solution`. */
  content: unknown;
  /** Null if the question was left blank. */
  answer: unknown;
  solution: unknown;
  /** Language of the exam. */
  locale: string;
}

/** One for each type in `src/lib/question-types`. */
const REVIEWS: Partial<Record<string, ComponentType<ReviewProps>>> = {
  "single-choice": ChoiceReview,
  "multiple-choice": ChoiceReview,
};

/** The learner's answer next to the right one. */
export function AnswerReview({ type, ...props }: ReviewProps & { type: string }) {
  const REVIEW = REVIEWS[type];
  if (!REVIEW) throw new Error(`No answer review for question type: ${type}`);
  return <REVIEW {...props} />;
}
