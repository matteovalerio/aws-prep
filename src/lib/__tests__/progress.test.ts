import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS, recordSession } from "@/lib/progress";
import { withShuffledOptions } from "@/lib/session";
import { BOX_DAYS, srsNext } from "@/lib/srs";
import { WrongCertificationError, mergeProgress, packProgress, unpackProgress } from "@/lib/transfer";
import { DAY_MS, sameAnswer } from "@/lib/utils";
import type { Progress, Question } from "@/types";

const q = (id: string, a = [0]): Question =>
  ({ id, d: "x", lvl: 1, q: "q", o: ["a", "b", "c", "d"], a, e: "e", k: "k", multi: a.length > 1 || undefined });

const NOW = 1_800_000_000_000;

describe("recordSession", () => {
  it("queues a missed question until it is right twice in a row", () => {
    const set = [q("a")];
    let p = recordSession(EMPTY_PROGRESS, "practice", { set, picked: { a: [1] }, flags: {} }, NOW);
    expect(p.hist.a).toMatchObject({ seen: 1, correct: 0, lapses: 1, wrong: true });
    p = recordSession(p, "practice", { set, picked: { a: [0] }, flags: {} }, NOW);
    expect(p.hist.a.wrong).toBe(true);
    p = recordSession(p, "practice", { set, picked: { a: [0] }, flags: {} }, NOW);
    expect(p.hist.a).toMatchObject({ seen: 3, correct: 2, streak: 2, wrong: false });
    expect(p.logs.map((l) => l.pct)).toEqual([100, 100, 0]);
  });

  it("skips unanswered questions in practice but counts them wrong in a mock exam", () => {
    const outcome = { set: [q("a")], picked: {}, flags: {} };
    expect(recordSession(EMPTY_PROGRESS, "practice", outcome, NOW).hist.a).toBeUndefined();
    expect(recordSession(EMPTY_PROGRESS, "exam", outcome, NOW).hist.a).toMatchObject({ seen: 1, wrong: true });
  });
});

describe("withShuffledOptions", () => {
  it("keeps the same correct options after shuffling", () => {
    const src = q("m", [0, 2]);
    for (let i = 0; i < 25; i++) {
      const s = withShuffledOptions(src);
      expect(s.a.map((x) => s.o[x]).sort()).toEqual(["a", "c"]);
      expect([...s.o].sort()).toEqual([...src.o].sort());
    }
  });
});

describe("srsNext", () => {
  it("moves between Leitner boxes", () => {
    const good = srsNext(undefined, "good", NOW);
    expect(good).toEqual({ box: 1, due: NOW + BOX_DAYS[1] * DAY_MS, reps: 1, lapses: 0 });
    expect(srsNext(good, "easy", NOW).box).toBe(3);
    expect(srsNext(good, "hard", NOW).box).toBe(1);
    expect(srsNext(good, "again", NOW)).toMatchObject({ box: 0, due: NOW, lapses: 1 });
    expect(srsNext({ box: 4, due: 0, reps: 9, lapses: 0 }, "easy", NOW).box).toBe(4);
  });
});

describe("transfer code", () => {
  const minute = 60_000;
  const p: Progress = {
    hist: { s01: { seen: 3, correct: 2, lapses: 1, streak: 2, wrong: false }, r02: { seen: 1, correct: 0, lapses: 1, streak: 0, wrong: true } },
    srs: { c0: { box: 2, due: 500 * minute, reps: 3, lapses: 1 }, qs01: { box: 0, due: 20 * minute, reps: 1, lapses: 0 } },
    logs: [{ t: 900 * minute, mode: "exam", n: 65, pct: 74 }, { t: 100 * minute, mode: "practice", n: 20, pct: 60 }],
    exam: { date: 5000 * minute, setOn: 50 * minute },
  };

  it("round-trips through JSON", () => {
    const code = JSON.stringify(packProgress("saa-c03", p));
    expect(unpackProgress(JSON.parse(code), "saa-c03")).toEqual(p);
  });

  it("accepts codes exported by the original single-file console", () => {
    const legacy = { v: 2, h: "s01:3.2.1.2", s: "c0:2.500.3.1", l: [[900, 74, 65, 1]], e: null };
    const out = unpackProgress(legacy, "saa-c03");
    expect(out.hist.s01).toEqual(p.hist.s01);
    expect(out.logs[0].mode).toBe("exam");
  });

  it("rejects a code from another certification and garbage", () => {
    expect(() => unpackProgress(packProgress("other", p), "saa-c03")).toThrow(WrongCertificationError);
    expect(() => unpackProgress("nope", "saa-c03")).toThrow();
    expect(() => unpackProgress({}, "saa-c03")).toThrow();
  });

  it("merging is idempotent and keeps the stronger record", () => {
    const other: Progress = { ...EMPTY_PROGRESS, hist: { s01: { seen: 5, correct: 1, lapses: 4, streak: 0, wrong: true } } };
    const once = mergeProgress(p, other);
    expect(once.hist.s01).toEqual({ seen: 5, correct: 2, lapses: 4, streak: 2, wrong: false });
    expect(mergeProgress(once, other)).toEqual(once);
    expect(mergeProgress(p, p)).toEqual(p);
  });
});

it("sameAnswer ignores order", () => {
  expect(sameAnswer([2, 0], [0, 2])).toBe(true);
  expect(sameAnswer([0], [0, 2])).toBe(false);
});
