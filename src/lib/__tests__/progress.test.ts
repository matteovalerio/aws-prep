import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS, canonical, recordSession, sanitizeProgress } from "@/lib/progress";
import { outcomeOnQuit, withShuffledOptions } from "@/lib/session";
import { BOX_DAYS, srsNext } from "@/lib/srs";
import {
  WrongCertificationError,
  mergeProgress,
  packProgress,
  unpackProgress,
} from "@/lib/transfer";
import { DAY_MS, sameAnswer } from "@/lib/utils";
import type { Progress, Question, Run } from "@/types";

const q = (id: string, a = [0]): Question => ({
  id,
  d: "x",
  lvl: 1,
  q: "q",
  o: ["a", "b", "c", "d"],
  a,
  e: "e",
  k: "k",
  multi: a.length > 1 || undefined,
});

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
    expect(p.logs.map(l => l.pct)).toEqual([100, 100, 0]);
  });

  it("skips unanswered questions in practice but counts them wrong in a mock exam", () => {
    const outcome = { set: [q("a")], picked: {}, flags: {} };
    expect(recordSession(EMPTY_PROGRESS, "practice", outcome, NOW).hist.a).toBeUndefined();
    expect(recordSession(EMPTY_PROGRESS, "exam", outcome, NOW).hist.a).toMatchObject({
      seen: 1,
      wrong: true,
    });
  });
});

describe("recordSession per-task breakdown", () => {
  const outcome = { set: [q("a")], picked: { a: [0] }, flags: {} };

  it("counts the answers of each task", () => {
    const p = recordSession(EMPTY_PROGRESS, "practice", outcome, NOW, { a: "1.1" });
    expect(p.logs[0].tasks).toEqual({ "1.1": { seen: 1, correct: 1 } });
  });

  it("logs no breakdown when no question has a task", () => {
    const p = recordSession(EMPTY_PROGRESS, "practice", outcome, NOW, {});
    expect(p.logs[0]).not.toHaveProperty("tasks");
  });
});

describe("outcomeOnQuit", () => {
  const practice: Run = { set: [q("a"), q("b")], mode: "practice", secs: 0 };
  const picked = { a: [0], b: [1] };

  it("keeps only the checked answers of a practice session", () => {
    const outcome = outcomeOnQuit(practice, { picked, checked: { a: true }, flags: {} });
    expect(outcome?.set.map(x => x.id)).toEqual(["a"]);
  });

  it("records nothing when no practice answer was checked", () => {
    expect(outcomeOnQuit(practice, { picked, checked: {}, flags: {} })).toBeNull();
  });

  it("records nothing when a mock exam is abandoned", () => {
    const exam: Run = { ...practice, mode: "exam", secs: 60 };
    expect(outcomeOnQuit(exam, { picked, checked: {}, flags: {} })).toBeNull();
  });
});

describe("withShuffledOptions", () => {
  it("keeps the same correct options after shuffling", () => {
    const src = q("m", [0, 2]);
    for (let i = 0; i < 25; i += 1) {
      const s = withShuffledOptions(src);
      expect(s.a.map(x => s.o[x]).sort()).toEqual(["a", "c"]);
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
    hist: {
      s01: { seen: 3, correct: 2, lapses: 1, streak: 2, wrong: false },
      r02: { seen: 1, correct: 0, lapses: 1, streak: 0, wrong: true },
    },
    srs: {
      c0: { box: 2, due: 500 * minute, reps: 3, lapses: 1 },
      qs01: { box: 0, due: 20 * minute, reps: 1, lapses: 0 },
    },
    logs: [
      { t: 900 * minute, mode: "exam", n: 65, pct: 74 },
      { t: 100 * minute, mode: "practice", n: 20, pct: 60 },
    ],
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
    expect(() => unpackProgress(packProgress("other", p), "saa-c03")).toThrow(
      WrongCertificationError,
    );
    expect(() => unpackProgress("nope", "saa-c03")).toThrow();
    expect(() => unpackProgress({}, "saa-c03")).toThrow();
  });

  it("merging is idempotent and keeps the higher counters with the latest streak", () => {
    const other: Progress = {
      ...EMPTY_PROGRESS,
      hist: { s01: { seen: 5, correct: 1, lapses: 4, streak: 0, wrong: true } },
    };
    const once = mergeProgress(p, other);
    expect(once.hist.s01).toEqual({ seen: 5, correct: 2, lapses: 4, streak: 0, wrong: true });
    expect(mergeProgress(once, other)).toEqual(once);
    expect(mergeProgress(p, p)).toEqual(p);
  });
});

it("sameAnswer ignores order", () => {
  expect(sameAnswer([2, 0], [0, 2])).toBe(true);
  expect(sameAnswer([0], [0, 2])).toBe(false);
});

describe("sync merge", () => {
  const a: Progress = {
    hist: { s01: { seen: 3, correct: 2, lapses: 1, streak: 2, wrong: false } },
    srs: {
      c0: { box: 2, due: 900, reps: 3, lapses: 0 },
      c1: { box: 1, due: 100, reps: 1, lapses: 0 },
    },
    logs: [{ t: 120000, mode: "exam", n: 65, pct: 70 }],
    exam: { date: 5000, setOn: 10 },
  };
  const b: Progress = {
    hist: {
      s01: { seen: 2, correct: 2, lapses: 0, streak: 2, wrong: false },
      r01: { seen: 1, correct: 1, lapses: 0, streak: 1, wrong: false },
    },
    srs: {
      c0: { box: 1, due: 950, reps: 3, lapses: 1 },
      c2: { box: 0, due: 5, reps: 1, lapses: 1 },
    },
    logs: [
      { t: 120000, mode: "practice", n: 65, pct: 70 },
      { t: 60000, mode: "practice", n: 10, pct: 50 },
    ],
    exam: { date: 0, setOn: 20 },
  };

  it("gives the same result on both sides, however often it runs", () => {
    const ab = mergeProgress(a, b),
      ba = mergeProgress(b, a);
    expect(canonical(ab)).toBe(canonical(ba));
    expect(canonical(mergeProgress(ab, a))).toBe(canonical(ab));
    expect(canonical(mergeProgress(b, ab))).toBe(canonical(ab));
    expect(ab.srs.c0.due).toBe(950);
    expect(ab.exam).toEqual({ date: 0, setOn: 20 });
  });

  describe("when a recovered question is missed again", () => {
    const withS01 = (h: Progress["hist"][string]): Progress => ({
      ...EMPTY_PROGRESS,
      hist: { s01: h },
    });
    const recovered = withS01({ seen: 3, correct: 2, lapses: 1, streak: 2, wrong: false });
    const missed = withS01({ seen: 4, correct: 2, lapses: 2, streak: 0, wrong: true });

    it("keeps it in the mastery queue, in either order", () => {
      expect(mergeProgress(missed, recovered)).toEqual(missed);
      expect(mergeProgress(recovered, missed)).toEqual(missed);
    });

    it("keeps it there when another device answered right as many times", () => {
      const right = withS01({ seen: 4, correct: 3, lapses: 1, streak: 3, wrong: false });
      const merged = mergeProgress(missed, right);
      expect(merged.hist.s01).toMatchObject({ streak: 0, wrong: true });
      expect(canonical(mergeProgress(right, missed))).toBe(canonical(merged));
    });
  });

  describe("when both sides hold the same session", () => {
    const session = { t: 120000, mode: "practice", n: 2, pct: 50 } as const;
    const withLogs = (...logs: Progress["logs"]): Progress => ({ ...EMPTY_PROGRESS, logs });
    const plain = withLogs(session);
    const detailed = withLogs({ ...session, tasks: { "1.1": { seen: 2, correct: 1 } } });

    it("keeps the copy with the per-task breakdown, in either order", () => {
      expect(mergeProgress(plain, detailed)).toEqual(detailed);
      expect(mergeProgress(detailed, plain)).toEqual(detailed);
    });

    it("picks the same copy in either order when the breakdowns differ", () => {
      const other = withLogs({ ...session, tasks: { "2.1": { seen: 2, correct: 1 } } });
      const merged = mergeProgress(detailed, other);
      expect(merged.logs).toHaveLength(1);
      expect(canonical(mergeProgress(other, detailed))).toBe(canonical(merged));
    });
  });

  it("lets a newer generation (reset or replace) win outright", () => {
    const reset: Progress = { ...EMPTY_PROGRESS, gen: 1 };
    expect(mergeProgress(a, reset)).toEqual(reset);
    expect(mergeProgress(reset, a)).toEqual(reset);
    const code = JSON.parse(JSON.stringify(packProgress("x", { ...a, gen: 3 })));
    expect(unpackProgress(code, "x").gen).toBe(3);
  });

  it("sanitizes hostile payloads into well-formed progress", () => {
    const out = sanitizeProgress({
      hist: {
        s01: { seen: "9", correct: -4, lapses: 2.7, streak: Infinity },
        bad: null,
        ["x".repeat(200)]: { seen: 1 },
      },
      srs: { c0: { box: 99, due: 5, reps: 1, lapses: 0 }, c1: "nope" },
      logs: [{ t: 1, mode: "weird", n: 5, pct: 900 }, 7, null],
      exam: "tomorrow",
      gen: -2,
      extra: { junk: true },
    });
    expect(out).toEqual({
      hist: { s01: { seen: 0, correct: 0, lapses: 2, streak: 0, wrong: true } },
      srs: { c0: { box: 4, due: 5, reps: 1, lapses: 0 } },
      logs: [{ t: 1, mode: "practice", n: 5, pct: 100 }],
      exam: null,
    });
    expect(sanitizeProgress(null)).toEqual({ hist: {}, srs: {}, logs: [], exam: null });
  });
});
