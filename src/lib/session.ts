import type { Question, QuestionHistory, Run, SessionOutcome } from "@/types";
import type { Bank } from "./bank";
import { shuffle } from "./utils";

type Hist = Record<string, QuestionHistory>;

/* Options are stored with the correct answer first, so every set must be
   shuffled per question and the answer indexes remapped accordingly. */
export const withShuffledOptions = (q: Question): Question => {
  const order = shuffle(q.o.map((_, i) => i));
  return {
    ...q,
    o: order.map(i => q.o[i]),
    a: q.a.map(ai => order.indexOf(ai)).sort((x, y) => x - y),
  };
};

/* past mistakes first, then least seen, then random */
const byPriority =
  (hist: Hist) =>
  (a: Question, b: Question): number => {
    const ha = hist[a.id],
      hb = hist[b.id];
    const wa = !!ha?.wrong,
      wb = !!hb?.wrong;
    if (wa !== wb) return wa ? -1 : 1;
    const sa = ha?.seen || 0,
      sb = hb?.seen || 0;
    if (sa !== sb) return sa - sb;
    return Math.random() - 0.5;
  };

/** Builds a domain-weighted set, prioritizing past mistakes and least-seen questions. */
export function buildExam(bank: Bank, n: number, hist: Hist): Question[] {
  const out: Question[] = [];
  bank.cert.domains.forEach(d => {
    const target = Math.round((d.weight / 100) * n);
    const pool = bank.cert.questions.filter(q => q.d === d.key).sort(byPriority(hist));
    out.push(...pool.slice(0, Math.min(target, pool.length)));
  });
  return shuffle(out).slice(0, n);
}

export interface PracticeFilter {
  domains: string[];
  /** Task statement codes; empty means all. */
  tasks: string[];
  length: number;
}

export function buildPracticeSet(bank: Bank, f: PracticeFilter, hist: Hist): Question[] {
  const { cert } = bank;
  const pool = cert.questions.filter(
    q => f.domains.includes(q.d) && (!f.tasks.length || f.tasks.includes(cert.tasks[q.id])),
  );
  return shuffle(pool.sort(byPriority(hist)).slice(0, Math.min(f.length, pool.length)));
}

/** Shuffled questions with the given ids, optionally capped. */
export function drillSet(bank: Bank, ids: readonly string[], max?: number): Question[] {
  const wanted = new Set(ids);
  const set = shuffle(bank.cert.questions.filter(q => wanted.has(q.id)));
  return max ? set.slice(0, max) : set;
}

export const taskSet = (bank: Bank, task: string, n = 10): Question[] =>
  shuffle(bank.cert.questions.filter(q => bank.cert.tasks[q.id] === task)).slice(0, n);

/** Task codes that have at least one question in the selected domains. */
export function availableTasks(bank: Bank, domains: readonly string[]): string[] {
  const s = new Set<string>();
  bank.cert.questions.forEach(q => {
    const t = bank.cert.tasks[q.id];
    if (domains.includes(q.d) && t) s.add(t);
  });
  return [...s].sort();
}

interface SessionAnswers extends Omit<SessionOutcome, "set"> {
  /** Practice questions whose answer was confirmed with "Check". */
  checked: Record<string, boolean>;
}

/** What to record when the learner quits mid-session, or null for nothing.
    Practice is self-paced, so quitting is a normal way to stop and keeps the
    checked answers; a mock exam counts only once submitted. */
export function outcomeOnQuit(
  { set, mode }: Run,
  { picked, checked, flags }: SessionAnswers,
): SessionOutcome | null {
  if (mode === "exam") return null;
  const answered = set.filter(q => checked[q.id]);
  return answered.length ? { set: answered, picked, flags } : null;
}
