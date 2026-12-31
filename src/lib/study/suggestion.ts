import { COVERED_SHARE, coverageLength, INTRO_LENGTH } from "./choose-questions";
import type { StudyProgress, TaskProgress } from "./progress";

const USUAL_LENGTH = 10;
const MIN_LENGTH = 5;
const MAX_MISTAKES = 20;
/** Days to leave between two mock exams. */
const MOCK_REST_DAYS = 2;

/** What to do today. The server chooses the questions. */
export type Suggestion =
  | { kind: "intro"; length: number }
  | {
      kind: "task";
      task: TaskProgress;
      length: number;
      /** Questions that would cover the task in one go. Null if it takes better answers,
          or if `length` is already enough. */
      coverageLength: number | null;
    }
  | { kind: "exam"; length: number }
  | { kind: "mistakes"; length: number }
  | { kind: "flashcards"; length: number }
  | { kind: "practice"; length: number };

/** One thing to do, from the phase of the study plan. Without an exam date ahead, or far
    from it, the point is to cover every task. */
export function suggestToday(progress: StudyProgress, examLength: number): Suggestion {
  const { plan, answers } = progress;
  if (answers === 0) return { kind: "intro", length: INTRO_LENGTH };
  if (!plan || plan.daysLeft < 0) return suggestCoverage(progress, USUAL_LENGTH);

  switch (plan.phase) {
    case "coverage":
      return suggestCoverage(progress, Math.max(MIN_LENGTH, plan.newPerDay));
    case "mocks": {
      const { daysSinceMockExam } = plan;
      const isRested = daysSinceMockExam === null || daysSinceMockExam >= MOCK_REST_DAYS;
      if (isRested) return { kind: "exam", length: examLength };
      return suggestMistakes(progress) ?? suggestCoverage(progress, USUAL_LENGTH);
    }
    case "consolidation":
      return suggestMistakes(progress) ?? suggestReview(progress);
  }
}

function suggestCoverage(progress: StudyProgress, length: number): Suggestion {
  const task = leastCovered(progress.tasks);
  if (!task) {
    return suggestMistakes(progress) ?? { kind: "practice", length: USUAL_LENGTH };
  }
  const taskLength = Math.min(length, task.questions);
  const toCover = Math.min(coverageLength(task.questions, task.seen), task.questions);
  const canCover = isToSee(task) && toCover > taskLength;
  return { kind: "task", task, length: taskLength, coverageLength: canCover ? toCover : null };
}

/** Whether the task still has too few questions seen. Otherwise only the answers are missing. */
export const isToSee = ({ seen, questions }: TaskProgress): boolean =>
  seen / questions < COVERED_SHARE;

function leastCovered(tasks: TaskProgress[]): TaskProgress | undefined {
  const share = (t: TaskProgress) => t.seen / t.questions;
  return tasks
    .filter(t => t.questions > 0 && !t.covered)
    .sort((a, b) => share(a) - share(b) || (a.percent ?? 0) - (b.percent ?? 0))[0];
}

function suggestMistakes({ mistakes }: StudyProgress): Suggestion | null {
  return mistakes > 0 ? { kind: "mistakes", length: Math.min(mistakes, MAX_MISTAKES) } : null;
}

/** No new topics in the last days. */
function suggestReview({ dueCards }: StudyProgress): Suggestion {
  return dueCards > 0
    ? { kind: "flashcards", length: dueCards }
    : { kind: "practice", length: USUAL_LENGTH };
}
