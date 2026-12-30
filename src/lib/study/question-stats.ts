import { getQuestionType } from "@/lib/question-types";
import { isRight, toPercent } from "./score";

/** How many learners gave the same answer to a version of a question. */
export interface AnswerCount {
  answer: unknown;
  score: number | null;
  count: number;
}

export interface VersionStats {
  version: number;
  status: string;
  /** Without the questions left blank. */
  answers: number;
  pending: number;
  /** Null without any answer that has a score. */
  correctPercent: number | null;
  /** By original id. With more than one choice the percentages add up to over 100. */
  items: { id: string; chosen: number; percent: number | null }[];
}

export function countAnswers(
  type: string,
  content: unknown,
  given: AnswerCount[],
): Omit<VersionStats, "version" | "status"> {
  const { itemIds, chosenItems } = getQuestionType(type);
  const answers = total(given);
  const pending = total(given.filter(g => g.score === null));
  return {
    answers,
    pending,
    correctPercent: toPercent(total(given.filter(g => isRight(g.score))), answers - pending),
    items: itemIds(content).map(id => {
      const chosen = total(given.filter(g => chosenItems(g.answer).includes(id)));
      return { id, chosen, percent: toPercent(chosen, answers) };
    }),
  };
}

const total = (given: AnswerCount[]): number => given.reduce((sum, g) => sum + g.count, 0);
