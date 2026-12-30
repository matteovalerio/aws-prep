import type { Certification, ExamDate, Progress, SessionLog } from "@/types";
import type { Bank } from "./bank";
import { DAY_MS } from "./utils";

/* Exam plan: phases derived from the days remaining, pacing from the
   learner's own rate, and a projection that says when it is too thin. */
export interface Phase {
  id: "coverage" | "mocks" | "consolidation";
  /** The phase applies while at least this many days remain. */
  from: number;
  label: string;
  note: string;
}

export const phasesFor = (cert: Certification): Phase[] => [
  {
    id: "coverage",
    from: 25,
    label: "Coverage",
    note: "Two task statements a week, weakest first, plus daily cards.",
  },
  {
    id: "mocks",
    from: 11,
    label: "Exam conditioning",
    note: `Full ${cert.exam.questions}-question mocks every two or three days, at the hour of the real exam.`,
  },
  {
    id: "consolidation",
    from: 0,
    label: "Consolidation",
    note: "Empty the mastery queue, no new topics, cram sheet at the end.",
  },
];

export interface TaskStat {
  k: string;
  /** Questions mapped to the task. */
  n: number;
  /** Distinct questions seen. */
  seen: number;
  cov: number;
  acc: number;
  done: boolean;
}

export const taskStats = (bank: Bank, hist: Progress["hist"]): TaskStat[] =>
  Object.keys(bank.cert.taskLabels).map(k => {
    const ids = bank.cert.questions.filter(q => bank.cert.tasks[q.id] === k).map(q => q.id);
    let seen = 0,
      attempts = 0,
      correct = 0;
    ids.forEach(id => {
      const h = hist[id];
      if (h?.seen) {
        seen += 1;
        attempts += h.seen;
        correct += h.correct;
      }
    });
    const cov = ids.length ? seen / ids.length : 0;
    const acc = attempts ? correct / attempts : 0;
    return { k, n: ids.length, seen, cov, acc, done: cov >= 0.7 && acc >= 0.75 };
  });

/* least-squares slope over session scores, used only when there is
   enough spread to mean anything */
export const trend = (logs: Pick<SessionLog, "t" | "pct">[]): { slope: number } | null => {
  const pts = logs.filter(l => l.t && typeof l.pct === "number").map(l => [l.t / DAY_MS, l.pct]);
  if (pts.length < 3) return null;
  const span = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0]));
  if (span < 2) return null;
  const n = pts.length;
  const mx = pts.reduce((a, p) => a + p[0], 0) / n;
  const my = pts.reduce((a, p) => a + p[1], 0) / n;
  const den = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  if (!den) return null;
  return { slope: pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / den };
};

export interface Plan {
  daysLeft: number;
  weeks: number;
  extraDays: number;
  phase: Phase;
  phases: Phase[];
  tasks: TaskStat[];
  tasksDone: number;
  /** Tasks that should be covered by today to stay on pace. */
  tasksTarget: number;
  unseen: number;
  /** Questions a day needed to see the whole bank ten days before the exam. */
  perDay: number;
  /** Questions a day actually answered over the last two weeks. */
  rate: number;
  current: number | null;
  projected: number | null;
  trendUp: boolean | null;
  daysSinceMock: number | null;
  dueCards: number;
}

export function computePlan(
  bank: Bank,
  exam: ExamDate | null,
  hist: Progress["hist"],
  logs: SessionLog[],
  dueCards: number,
  now = Date.now(),
): Plan | null {
  if (!exam?.date) return null;
  const phases = phasesFor(bank.cert);
  const daysLeft = Math.max(0, Math.ceil((exam.date - now) / DAY_MS));
  const phase = phases.find(p => daysLeft >= p.from) || phases[phases.length - 1];
  const ts = taskStats(bank, hist);
  const tasksDone = ts.filter(t => t.done).length;

  /* where the coverage phase should be by today */
  const start = exam.setOn || now;
  const coverEnd = exam.date - phases[0].from * DAY_MS;
  const coverSpan = Math.max(1, coverEnd - start);
  const coverProgress = Math.min(1, Math.max(0, (now - start) / coverSpan));
  const tasksTarget = Math.round(ts.length * coverProgress);

  const unseen = bank.cert.questions.filter(q => !hist[q.id]?.seen).length;
  const answeredIn = logs.filter(l => l.t > now - 14 * DAY_MS);
  const windowDays = answeredIn.length
    ? Math.max(1, (now - Math.min(...answeredIn.map(l => l.t))) / DAY_MS)
    : 0;
  const rate = windowDays ? answeredIn.reduce((a, l) => a + l.n, 0) / windowDays : 0;
  const perDay = daysLeft > 0 ? Math.ceil(unseen / Math.max(1, daysLeft - 10)) : 0;

  /* Current form is the honest number: the mean of the last three sessions.
     A projection is only offered inside three weeks, extrapolated at most
     14 days and capped at 8 points of drift, because a straight line
     through a handful of sessions two months out is noise, not forecast. */
  const recent = logs.slice(0, 3);
  const current = recent.length
    ? Math.round(recent.reduce((a, l) => a + l.pct, 0) / recent.length)
    : null;
  const tr = trend(logs);
  const horizon = Math.min(daysLeft, 14);
  const projected =
    current !== null && daysLeft <= 21
      ? Math.round(
          Math.min(
            100,
            Math.max(
              0,
              Math.min(current + 8, Math.max(current - 8, current + (tr ? tr.slope * horizon : 0))),
            ),
          ),
        )
      : null;
  const lastMock = logs.filter(l => l.mode === "exam").sort((a, b) => b.t - a.t)[0];
  const daysSinceMock = lastMock ? Math.floor((now - lastMock.t) / DAY_MS) : null;

  return {
    daysLeft,
    weeks: Math.floor(daysLeft / 7),
    extraDays: daysLeft % 7,
    phase,
    phases,
    tasks: ts,
    tasksDone,
    tasksTarget,
    unseen,
    perDay,
    rate,
    current,
    projected,
    trendUp: tr ? tr.slope > 0.15 : null,
    daysSinceMock,
    dueCards,
  };
}
