import { isRight } from "./score";

export interface QuestionRecord {
  /** Every answer, including those still to be evaluated. */
  seen: number;
  correct: number;
  lapses: number;
  /** Correct answers in a row, up to the latest one. */
  streak: number;
}

/** By question id. Questions never answered are missing. */
export type StudyHistory = Map<string, QuestionRecord>;

const STREAK_TO_MASTER = 2;

/** `answers` go from the oldest to the latest. */
export function toHistory(answers: { questionId: string; score: number | null }[]): StudyHistory {
  const history: StudyHistory = new Map();
  for (const { questionId, score } of answers) {
    const record = history.get(questionId) ?? { seen: 0, correct: 0, lapses: 0, streak: 0 };
    history.set(questionId, addAnswer(record, score));
  }
  return history;
}

function addAnswer(record: QuestionRecord, score: number | null): QuestionRecord {
  const seen = record.seen + 1;
  if (score === null) return { ...record, seen };
  if (isRight(score)) {
    return { ...record, seen, correct: record.correct + 1, streak: record.streak + 1 };
  }
  return { ...record, seen, lapses: record.lapses + 1, streak: 0 };
}

/** Missed at least once, and not answered correctly enough times in a row since. */
export const isMistake = (record: QuestionRecord | undefined): boolean =>
  record !== undefined && record.lapses > 0 && record.streak < STREAK_TO_MASTER;
