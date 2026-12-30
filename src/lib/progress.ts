import type {
  DeckCard,
  Domain,
  Progress,
  QuestionHistory,
  SessionLog,
  SessionMode,
  SessionOutcome,
} from "@/types";
import type { Bank } from "./bank";
import { BOX_DAYS } from "./srs";
import { isSameLocalDay, sameAnswer } from "./utils";

export const EMPTY_PROGRESS: Progress = Object.freeze({ hist: {}, srs: {}, logs: [], exam: null });

/** Number of recent sessions kept in the log. */
export const MAX_LOGS = 12;

/** Folds a finished session into the learner's history and session log. `taskOf`
    (question id -> task statement code) is optional so existing call sites and
    tests that do not care about the per-task breakdown keep working unchanged. */
export function recordSession(
  p: Progress,
  mode: SessionMode,
  o: SessionOutcome,
  now = Date.now(),
  taskOf?: Record<string, string>,
): Progress {
  const hist = { ...p.hist };
  o.set.forEach(q => {
    const sel = o.picked[q.id] || [];
    /* in practice an untouched question is skipped; in a mock exam it is wrong */
    if (!sel.length && mode !== "exam") return;
    const ok = sameAnswer(sel, q.a);
    const prev: QuestionHistory = hist[q.id] || {
      seen: 0,
      correct: 0,
      wrong: false,
      streak: 0,
      lapses: 0,
    };
    const streak = ok ? (prev.streak || 0) + 1 : 0;
    const lapses = (prev.lapses || 0) + (ok ? 0 : 1);
    /* a missed question leaves the queue only after two correct answers in a row */
    hist[q.id] = {
      seen: prev.seen + 1,
      correct: prev.correct + (ok ? 1 : 0),
      streak,
      lapses,
      wrong: lapses > 0 && streak < 2,
    };
  });
  const correct = o.set.filter(q => sameAnswer(o.picked[q.id] || [], q.a)).length;
  let tasks: SessionLog["tasks"];
  if (taskOf) {
    tasks = {};
    o.set.forEach(q => {
      const k = taskOf[q.id];
      if (!k) return;
      const ok = sameAnswer(o.picked[q.id] || [], q.a);
      const prev = tasks![k] || { seen: 0, correct: 0 };
      tasks![k] = { seen: prev.seen + 1, correct: prev.correct + (ok ? 1 : 0) };
    });
  }
  /* whole minutes, the resolution of the transfer code, so a session never merges as two */
  const log: SessionLog = {
    t: Math.round(now / 60000) * 60000,
    mode,
    n: o.set.length,
    pct: Math.round((correct / o.set.length) * 100),
    /* an empty breakdown is left out, as sanitizeProgress does: a copy that differs
       from the server's would sync forever */
    ...(tasks && Object.keys(tasks).length ? { tasks } : {}),
  };
  return { ...p, hist, logs: [log, ...p.logs].slice(0, MAX_LOGS) };
}

export interface TodayTaskStat {
  k: string;
  seen: number;
  correct: number;
}
export interface TodaySummary {
  sessions: number;
  questions: number;
  correct: number;
  perTask: TodayTaskStat[];
}

/** What the learner actually did today, from the session log's per-task breakdown.
    Sessions recorded before this field existed (or imported from a transfer code,
    which does not carry it) are still counted towards sessions/questions/correct,
    just not broken down by task. */
export function todaySummary(logs: Progress["logs"], now = Date.now()): TodaySummary {
  const todays = logs.filter(l => isSameLocalDay(l.t, now));
  const perTask = new Map<string, TodayTaskStat>();
  todays.forEach(l =>
    Object.entries(l.tasks || {}).forEach(([k, s]) => {
      const prev = perTask.get(k) || { k, seen: 0, correct: 0 };
      perTask.set(k, { k, seen: prev.seen + s.seen, correct: prev.correct + s.correct });
    }),
  );
  return {
    sessions: todays.length,
    questions: todays.reduce((a, l) => a + l.n, 0),
    correct: todays.reduce((a, l) => a + Math.round((l.pct / 100) * l.n), 0),
    perTask: [...perTask.values()].sort((a, b) => b.seen - a.seen),
  };
}

/** The domain a task statement code belongs to ("3.3" -> the 3rd domain), relying
    on the "domain.sub" numbering shared by every certification's task codes. */
export const taskDomain = (k: string, domains: readonly Domain[]): Domain | undefined =>
  domains[parseInt(k, 10) - 1];

export interface DailyActivity {
  dateLabel: string;
  total: number;
  byDomain: Record<string, number>;
  /** Questions from sessions with no per-task breakdown (older sessions, or
      imported from a transfer code) — cannot be attributed to a domain. */
  other: number;
}

/** Session volume per local calendar day, split by domain. Bounded by how many
    sessions `logs` keeps (`MAX_LOGS`), so this is a short recent window, not a
    full history — read as "the last few days of practice", not a long trend. */
export function dailyDomainTotals(
  logs: Progress["logs"],
  domains: readonly Domain[],
): DailyActivity[] {
  const days = new Map<string, DailyActivity>();
  [...logs]
    .sort((a, b) => a.t - b.t)
    .forEach(l => {
      const key = new Date(l.t).toDateString();
      const day = days.get(key) || {
        dateLabel: new Date(l.t).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        total: 0,
        byDomain: {},
        other: 0,
      };
      let attributed = 0;
      if (l.tasks) {
        Object.entries(l.tasks).forEach(([k, s]) => {
          const d = taskDomain(k, domains);
          if (d) day.byDomain[d.key] = (day.byDomain[d.key] || 0) + s.seen;
          attributed += s.seen;
        });
      }
      /* questions this log can't attribute to a domain: no breakdown at all, or a
       few ids inside it with no task mapping — either way, stays in "other" so
       the stacked segments always sum to the bar's own total */
      day.other += Math.max(0, l.n - attributed);
      day.total += l.n;
      days.set(key, day);
    });
  return [...days.values()];
}

/* the deck mixes the curated concept cards with cards generated from
   every question the learner has ever missed */
export function buildDeck(bank: Bank, hist: Progress["hist"]): DeckCard[] {
  const base: DeckCard[] = bank.cert.cards.map((c, i) => ({
    key: `c${i}`,
    cat: c.c,
    front: c.f,
    back: c.b,
  }));
  const gen: DeckCard[] = bank.cert.questions
    .filter(q => (hist[q.id]?.lapses || 0) > 0)
    .map(q => ({
      key: `q${q.id}`,
      cat: `From your mistakes · ${bank.domains[q.d]?.label ?? q.d}`,
      gen: true,
      front: q.q,
      back: `${q.a.map(i => `✔ ${q.o[i]}`).join("\n")}\n\n${q.k}\n\n${q.e}`,
    }));
  return [...base, ...gen];
}

export interface DomainStat {
  seen: number;
  correct: number;
}
export type DomainStats = Record<string, DomainStat>;

export function domainStats(bank: Bank, hist: Progress["hist"]): DomainStats {
  const s: DomainStats = {};
  bank.domainKeys.forEach(d => (s[d] = { seen: 0, correct: 0 }));
  Object.entries(hist).forEach(([id, h]) => {
    const q = bank.questionsById.get(id);
    if (!q || !h.seen || !s[q.d]) return;
    s[q.d].seen += h.seen;
    s[q.d].correct += h.correct;
  });
  return s;
}

export interface Totals {
  seen: number;
  correct: number;
  /** Distinct questions answered at least once. */
  touched: number;
  /** Weakest domain key, once there is enough data. */
  weak?: string;
  /** 0-100: accuracy blended with coverage, weighted by domain. */
  readiness: number;
}

export function totals(bank: Bank, stats: DomainStats, hist: Progress["hist"]): Totals {
  const keys = bank.domainKeys;
  const seen = keys.reduce((a, d) => a + stats[d].seen, 0);
  const correct = keys.reduce((a, d) => a + stats[d].correct, 0);
  const touched = Object.keys(hist).filter(k => hist[k].seen).length;
  const weak = keys
    .filter(d => stats[d].seen >= 3)
    .sort((a, b) => stats[a].correct / stats[a].seen - stats[b].correct / stats[b].seen)[0];
  const readiness = bank.cert.domains.reduce((acc, d) => {
    const st = stats[d.key];
    const size = bank.cert.questions.filter(q => q.d === d.key).length;
    const cov = size ? Math.min(st.seen / (size * 0.8), 1) : 0;
    const accuracy = st.seen ? st.correct / st.seen : 0;
    return acc + (d.weight / 100) * accuracy * (0.55 + 0.45 * cov);
  }, 0);
  return { seen, correct, touched, weak, readiness: Math.round(readiness * 100) };
}

export const masteryQueue = (hist: Progress["hist"]): string[] =>
  Object.keys(hist).filter(k => hist[k].wrong);

/* ── untrusted input ────────────────────────────────────────── */

const MAX_RECORDS = 5000;
const count = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const entries = (v: unknown): [string, Record<string, unknown>][] =>
  (isRecord(v) ? Object.entries(v) : [])
    .filter((e): e is [string, Record<string, unknown>] => e[0].length <= 80 && isRecord(e[1]))
    .slice(0, MAX_RECORDS);

/** Rebuilds a well-formed Progress from anything: saved data, a pasted code or a network payload. */
export function sanitizeProgress(data: unknown): Progress {
  const d = isRecord(data) ? data : {};
  const hist: Progress["hist"] = {};
  entries(d.hist).forEach(([id, h]) => {
    const lapses = count(h.lapses),
      streak = count(h.streak);
    hist[id] = {
      seen: count(h.seen),
      correct: count(h.correct),
      lapses,
      streak,
      wrong: lapses > 0 && streak < 2,
    };
  });
  const srs: Progress["srs"] = {};
  entries(d.srs).forEach(([key, s]) => {
    srs[key] = {
      box: Math.min(BOX_DAYS.length - 1, count(s.box)),
      due: count(s.due),
      reps: count(s.reps),
      lapses: count(s.lapses),
    };
  });
  const logs: Progress["logs"] = (Array.isArray(d.logs) ? d.logs : [])
    .filter(isRecord)
    .slice(0, MAX_LOGS)
    .map(l => {
      const tasks: NonNullable<Progress["logs"][number]["tasks"]> = {};
      entries(l.tasks).forEach(([k, s]) => {
        tasks[k] = { seen: count(s.seen), correct: count(s.correct) };
      });
      return {
        t: count(l.t),
        mode: l.mode === "exam" ? "exam" : "practice",
        n: count(l.n),
        pct: Math.min(100, count(l.pct)),
        ...(Object.keys(tasks).length ? { tasks } : {}),
      };
    });
  const exam = isRecord(d.exam) ? { date: count(d.exam.date), setOn: count(d.exam.setOn) } : null;
  const gen = count(d.gen);
  return { hist, srs, logs, exam, ...(gen ? { gen } : {}) };
}

const sorted = <T>(o: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.keys(o)
      .sort()
      .map(k => [k, o[k]]),
  );

/** Deterministic JSON: equal progress always serializes to the same string. */
export const canonical = (p: Progress): string =>
  JSON.stringify({
    hist: sorted(p.hist),
    srs: sorted(p.srs),
    logs: p.logs,
    exam: p.exam,
    gen: p.gen || 0,
  });
