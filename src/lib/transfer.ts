import type { Progress, QuestionHistory, SessionLog } from "@/types";
import { MAX_LOGS, sanitizeProgress } from "./progress";

/* Progress portability: export/import a transfer code. Merge is additive
   so neither side is lost. */
export const PROGRESS_VERSION = 2;

export interface PackedProgress {
  v: number;
  /** Certification id. Absent in codes exported before multi-certification support. */
  c?: string;
  h: string;
  s: string;
  l: [number, number, number, number][];
  e: [number, number] | null;
  /** Reset generation, when not zero. */
  g?: number;
}

/* The transfer code is packed into short strings: a full history is
   about 5 KB instead of 22 KB, which matters when pasting on a phone. */
export const packProgress = (
  certId: string,
  { hist, srs, logs, exam, gen }: Progress,
): PackedProgress => ({
  v: PROGRESS_VERSION,
  c: certId,
  h: Object.entries(hist)
    .map(([id, x]) => `${id}:${x.seen || 0}.${x.correct || 0}.${x.lapses || 0}.${x.streak || 0}`)
    .join(";"),
  s: Object.entries(srs)
    .map(
      ([k, x]) =>
        `${k}:${x.box || 0}.${Math.round((x.due || 0) / 60000)}.${x.reps || 0}.${x.lapses || 0}`,
    )
    .join(";"),
  l: logs.map(l => [Math.round(l.t / 60000), l.pct, l.n, l.mode === "exam" ? 1 : 0]),
  e: exam ? [Math.round(exam.date / 60000), Math.round((exam.setOn || exam.date) / 60000)] : null,
  ...(gen ? { g: gen } : {}),
});

export class WrongCertificationError extends Error {
  constructor(public readonly found: string) {
    super(`Code belongs to certification "${found}"`);
  }
}

/** Reads a transfer code. Unpacked version 1 payloads are still accepted. */
export const unpackProgress = (data: unknown, certId: string): Progress => {
  if (!data || typeof data !== "object") throw new Error("shape");
  // biome-ignore lint/suspicious/noExplicitAny: untrusted pasted JSON, validated field by field below
  const d = data as any;
  if (typeof d.c === "string" && d.c !== certId) throw new WrongCertificationError(d.c);
  if (d.hist) return sanitizeProgress(d);
  if (typeof d.h !== "string") throw new Error("shape");
  const hist: Progress["hist"] = {};
  const srs: Progress["srs"] = {};
  d.h
    .split(";")
    .filter(Boolean)
    .forEach((row: string) => {
      const [id, vals] = row.split(":");
      const [seen, correct, lapses, streak] = (vals || "").split(".").map(Number);
      hist[id] = {
        seen: seen || 0,
        correct: correct || 0,
        lapses: lapses || 0,
        streak: streak || 0,
        wrong: (lapses || 0) > 0 && (streak || 0) < 2,
      };
    });
  String(d.s || "")
    .split(";")
    .filter(Boolean)
    .forEach(row => {
      const i = row.indexOf(":");
      const [box, dueMin, reps, lapses] = row
        .slice(i + 1)
        .split(".")
        .map(Number);
      srs[row.slice(0, i)] = {
        box: box || 0,
        due: (dueMin || 0) * 60000,
        reps: reps || 0,
        lapses: lapses || 0,
      };
    });
  const logs: Progress["logs"] = (Array.isArray(d.l) ? d.l : []).map(
    ([t, pct, n, ex]: number[]) => ({
      t: t * 60000,
      pct,
      n,
      mode: ex ? "exam" : "practice",
    }),
  );
  const exam = Array.isArray(d.e) ? { date: d.e[0] * 60000, setOn: d.e[1] * 60000 } : null;
  return sanitizeProgress({ hist, srs, logs, exam, gen: d.g });
};

/* Two copies of a session can differ only in the per-task breakdown, which a
   transfer code does not carry. The copy that has it wins; if both do, the
   string order is an arbitrary choice that every device makes the same way. */
const uniqueSessions = (logs: SessionLog[]): SessionLog[] => {
  const byKey = new Map<string, SessionLog>();
  logs.forEach(l => {
    const key = [l.t, l.n, l.pct, l.mode].join(":");
    const kept = byKey.get(key);
    if (!kept || breakdownRank(l) > breakdownRank(kept)) byKey.set(key, l);
  });
  return [...byKey.values()];
};

const breakdownRank = (l: SessionLog): string => (l.tasks ? JSON.stringify(l.tasks) : "");

/* Unlike the other counters the streak goes back to zero, on a miss, so the
   higher one may be out of date. On a tie the lower one wins: better to ask a
   question once more than to drop a missed one from the mastery queue. */
const latestStreak = (a: QuestionHistory, b: QuestionHistory): number => {
  if (a.seen !== b.seen) return a.seen > b.seen ? a.streak : b.streak;
  return Math.min(a.streak, b.streak);
};

/* Merging must give the same result whichever side it runs on and
   however often it runs: the browser and the sync server both merge, and
   they have to converge. Hence max() and explicit tie-breaks throughout. */
export const mergeProgress = (a: Progress, b: Progress): Progress => {
  const ga = a.gen || 0,
    gb = b.gen || 0;
  /* a reset or a "replace" starts a new generation, which wins outright */
  if (ga !== gb) return ga > gb ? a : b;

  const hist = { ...a.hist };
  Object.entries(b.hist || {}).forEach(([id, h]) => {
    const p = hist[id];
    if (!p) {
      hist[id] = h;
      return;
    }
    /* max, not sum: importing the same progress twice must not inflate
       the counters, so a repeated merge is a no-op */
    const seen = Math.max(p.seen || 0, h.seen || 0);
    const correct = Math.max(p.correct || 0, h.correct || 0);
    const lapses = Math.max(p.lapses || 0, h.lapses || 0);
    const streak = latestStreak(p, h);
    hist[id] = { seen, correct, lapses, streak, wrong: lapses > 0 && streak < 2 };
  });
  const srs = { ...a.srs };
  Object.entries(b.srs || {}).forEach(([k, v]) => {
    const p = srs[k];
    /* the more reviewed schedule wins; ties go to the later due date */
    const newer =
      !p || (v.reps - p.reps || v.due - p.due || v.box - p.box || v.lapses - p.lapses) > 0;
    srs[k] = newer ? v : p;
  });
  const logs = uniqueSessions([...(a.logs || []), ...(b.logs || [])])
    .sort((x, y) => y.t - x.t || y.n - x.n || y.pct - x.pct || x.mode.localeCompare(y.mode))
    .slice(0, MAX_LOGS);
  const ea = a.exam,
    eb = b.exam;
  const exam = !ea ? eb : !eb ? ea : (eb.setOn - ea.setOn || eb.date - ea.date) > 0 ? eb : ea;
  return { hist, srs, logs, exam, ...(ga ? { gen: ga } : {}) };
};
