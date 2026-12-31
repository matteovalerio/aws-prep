import type { ComponentType } from "react";
import { ChoiceAnswer } from "./ChoiceAnswer";

export interface AnswerProps {
  /** Its shape depends on the question type, like that of `answer`. */
  content: unknown;
  /** Null while there is none. */
  answer: unknown;
  /** `isComplete` is false while something is still to choose. */
  onAnswer: (answer: unknown, isComplete: boolean) => void;
  /** Language of the exam. */
  locale: string;
}

/** One for each type in `src/lib/question-types`. */
const FIELDS: Partial<Record<string, ComponentType<AnswerProps>>> = {
  "single-choice": ChoiceAnswer,
  "multiple-choice": ChoiceAnswer,
};

/** Where the learner answers, in the form the question type needs. */
export function AnswerField({ type, ...props }: AnswerProps & { type: string }) {
  const FIELD = FIELDS[type];
  if (!FIELD) throw new Error(`No answer field for question type: ${type}`);
  return <FIELD {...props} />;
}
