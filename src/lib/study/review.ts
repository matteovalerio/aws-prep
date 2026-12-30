import type { SessionResult } from "./results";
import { isRight } from "./score";

type Question = SessionResult["questions"][number];

export const REVIEW_FILTERS = ["wrong", "flagged", "all"] as const;

export type ReviewFilter = (typeof REVIEW_FILTERS)[number];

export type Verdict = "right" | "wrong" | "blank" | "pending";

export function verdictOf({ answered, score }: Pick<Question, "answered" | "score">): Verdict {
  if (!answered) return "blank";
  if (score === null) return "pending";
  return isRight(score) ? "right" : "wrong";
}

const isMissed = (question: Question): boolean => ["wrong", "blank"].includes(verdictOf(question));

/** The questions to review, the most useful first: missed, then flagged, then the others. */
export function questionsToReview(questions: Question[], filter: ReviewFilter): Question[] {
  const missed = questions.filter(isMissed);
  if (filter === "wrong") return missed;
  const flagged = questions.filter(q => q.flagged && !isMissed(q));
  if (filter === "flagged") return [...missed.filter(q => q.flagged), ...flagged];
  return [...missed, ...flagged, ...questions.filter(q => !isMissed(q) && !q.flagged)];
}
