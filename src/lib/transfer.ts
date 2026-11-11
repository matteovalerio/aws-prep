import type { Progress } from "@/types";
import { MAX_LOGS } from "./progress";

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
}

/* The transfer code is packed into short strings: a full history is
   about 5 KB instead of 22 KB, which matters when pasting on a phone. */
export const packProgress = (certId: string, { hist, srs, logs, exam }: Progress): PackedProgress => ({
  v: PROGRESS_VERSION,
  c: certId,
  h: Object.entries(hist).map(([id, x]) => `${id}:${x.seen || 0}.${x.correct || 0}.${x.lapses || 0}.${x.streak || 0}`).join(";"),
  s: Object.entries(srs).map(([k, x]) => `${k}:${x.box || 0}.${Math.round((x.due || 0) / 60000)}.${x.reps || 0}.${x.lapses || 0}`).join(";"),
  l: logs.map((l) => [Math.round(l.t / 60000), l.pct, l.n, l.mode === "exam" ? 1 : 0]),
  e: exam?.date ? [Math.round(exam.date / 60000), Math.round((exam.setOn || exam.date) / 60000)] : null,
});

export class WrongCertificationError extends Error {
  constructor(public readonly found: string) {
    super(`Code belongs to certification "${found}"`);
  }
}

/** Reads a transfer code. Unpacked version 1 payloads are still accepted. */
export const unpackProgress = (data: unknown, certId: string): Progress => {
  if (!data || typeof data !== "object") throw new Error("shape");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untrusted pasted JSON, validated field by field below
  const d = data as any;
  if (typeof d.c === "string" && d.c !== certId) throw new WrongCertificationError(d.c);
  if (d.hist) return { hist: d.hist, srs: d.srs || {}, logs: d.logs || [], exam: d.exam || null };
  if (typeof d.h !== "string") throw new Error("shape");
  const hist: Progress["hist"] = {};
  const srs: Progress["srs"] = {};
  d.h.split(";").filter(Boolean).forEach((row: string) => {
    const [id, vals] = row.split(":");
    const [seen, correct, lapses, streak] = (vals || "").split(".").map(Number);
    hist[id] = { seen: seen || 0, correct: correct || 0, lapses: lapses || 0, streak: streak || 0, wrong: (lapses || 0) > 0 && (streak || 0) < 2 };
  });
  String(d.s || "").split(";").filter(Boolean).forEach((row) => {
    const i = row.indexOf(":");
    const [box, dueMin, reps, lapses] = row.slice(i + 1).split(".").map(Number);
    srs[row.slice(0, i)] = { box: box || 0, due: (dueMin || 0) * 60000, reps: reps || 0, lapses: lapses || 0 };
  });
  const logs: Progress["logs"] = (Array.isArray(d.l) ? d.l : []).map(([t, pct, n, ex]: number[]) => ({
    t: t * 60000, pct, n, mode: ex ? "exam" : "practice",
  }));
  const exam = Array.isArray(d.e) ? { date: d.e[0] * 60000, setOn: d.e[1] * 60000 } : null;
  return { hist, srs, logs, exam };
};

export const mergeProgress = (a: Progress, b: Progress): Progress => {
  const hist = { ...a.hist };
  Object.entries(b.hist || {}).forEach(([id, h]) => {
    const p = hist[id];
    if (!p) { hist[id] = h; return; }
    /* max, not sum: importing the same code twice must not inflate the
       counters, so a repeated merge is a no-op */
    const seen = Math.max(p.seen || 0, h.seen || 0);
    const correct = Math.max(p.correct || 0, h.correct || 0);
    const lapses = Math.max(p.lapses || 0, h.lapses || 0);
    const streak = Math.max(p.streak || 0, h.streak || 0);
    hist[id] = { seen, correct, lapses, streak, wrong: lapses > 0 && streak < 2 };
  });
  const srs = { ...a.srs };
  Object.entries(b.srs || {}).forEach(([k, v]) => {
    const p = srs[k];
    srs[k] = !p || (v.reps || 0) > (p.reps || 0) ? v : p;
  });
  const seenLog = new Set<string>();
  const logs = [...(a.logs || []), ...(b.logs || [])]
    .filter((l) => { const k = l.t + ":" + l.n; if (seenLog.has(k)) return false; seenLog.add(k); return true; })
    .sort((x, y) => y.t - x.t).slice(0, MAX_LOGS);
  const ea = a.exam, eb = b.exam;
  const exam = !ea ? eb : !eb ? ea : (eb.setOn || 0) > (ea.setOn || 0) ? eb : ea;
  return { hist, srs, logs, exam };
};
