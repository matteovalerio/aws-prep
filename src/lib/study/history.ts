export interface QuestionRecord {
  seen: number;
  lapses: number;
  /** Correct answers in a row, up to the latest one. */
  streak: number;
}

/** By question id. Questions never answered are missing. */
export type StudyHistory = Map<string, QuestionRecord>;

const STREAK_TO_MASTER = 2;

/** `answers` go from the oldest to the latest. */
export function toHistory(answers: { questionId: string; correct: boolean }[]): StudyHistory {
  const history: StudyHistory = new Map();
  for (const { questionId, correct } of answers) {
    const { seen, lapses, streak } = history.get(questionId) ?? { seen: 0, lapses: 0, streak: 0 };
    history.set(questionId, {
      seen: seen + 1,
      lapses: correct ? lapses : lapses + 1,
      streak: correct ? streak + 1 : 0,
    });
  }
  return history;
}

/** Missed at least once, and not answered correctly enough times in a row since. */
export const isMistake = (record: QuestionRecord | undefined): boolean =>
  record !== undefined && record.lapses > 0 && record.streak < STREAK_TO_MASTER;
