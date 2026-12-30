/** A partial score is not a right answer: the question is still to be reviewed. */
export const isRight = (score: number | null): boolean => score === 1;

export interface Tally {
  total: number;
  correct: number;
  /** Answers still to be evaluated. They are left out of `percent`. */
  pending: number;
  /** Mean score, as a whole percentage. Null while nothing has a score. */
  percent: number | null;
}

export function tally(answers: { score: number | null }[]): Tally {
  const scores = answers.map(a => a.score).filter(score => score !== null);
  const points = scores.reduce((sum, score) => sum + score, 0);
  return {
    total: answers.length,
    correct: scores.filter(isRight).length,
    pending: answers.length - scores.length,
    percent: toPercent(points, scores.length),
  };
}

export const toPercent = (part: number, whole: number): number | null =>
  whole === 0 ? null : Math.round((part / whole) * 100);
