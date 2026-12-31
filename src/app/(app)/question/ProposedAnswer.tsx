import type { ComponentType } from "react";
import { ChoiceProposal } from "./ChoiceProposal";

export interface ProposalProps {
  /** Its shape depends on the question type, like that of an answer. */
  content: unknown;
  /** Null while there is none. */
  answer: unknown;
  onAnswer: (answer: unknown) => void;
  /** Language of the question. */
  locale: string;
}

/** One for each type in `src/lib/question-types`. */
const PROPOSALS: Partial<Record<string, ComponentType<ProposalProps>>> = {
  "single-choice": ChoiceProposal,
  "multiple-choice": ChoiceProposal,
};

/** Where the learner says which answer they think is right. Leaving it out is fine. */
export function ProposedAnswer({ type, ...props }: ProposalProps & { type: string }) {
  const PROPOSAL = PROPOSALS[type];
  if (!PROPOSAL) throw new Error(`No proposed answer for question type: ${type}`);
  return <PROPOSAL {...props} />;
}
