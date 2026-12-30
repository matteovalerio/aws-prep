import { describe, expect, it } from "vitest";
import saaC03 from "@/certifications/saa-c03";
import { buildBank } from "@/lib/bank";
import { computePlan, taskStats } from "@/lib/plan";
import { domainStats, EMPTY_PROGRESS, recordSession, totals } from "@/lib/progress";
import { computeProgress, type ProgressInput } from "../progress";
import type { StudyAnswer } from "../results";

const at = (time: string) => new Date(time);
const NOW = at("2027-01-10T12:00:00Z");

const DEMO: ProgressInput = {
  domains: [
    { key: "net", weight: 60 },
    { key: "sec", weight: 40 },
  ],
  tasks: ["1.1", "2.1"],
  questions: [
    { id: "n1", domain: "net", task: "1.1", concepts: ["cache"] },
    { id: "n2", domain: "net", task: "1.1", concepts: [] },
    { id: "s1", domain: "sec", task: "2.1", concepts: ["cache"] },
  ],
  answers: [],
  exam: null,
  deck: [],
  timeZone: "Europe/Rome",
  now: NOW,
};

const answerTo = (questionId: string, score: number | null, extra: Partial<StudyAnswer> = {}) => {
  const { domain, task } = DEMO.questions.find(q => q.id === questionId)!;
  const base = { sessionId: "s", kind: "practice" as const, questionId, domain, task, score };
  return { ...base, startedAt: NOW, endedAt: NOW, answeredAt: NOW, ...extra };
};

const progress = (input: Partial<ProgressInput>) => computeProgress({ ...DEMO, ...input });

describe("progress", () => {
  it("has no percentages, rather than zeros, before the first answer", () => {
    const { percent, readiness, weakestDomain, days, domains } = progress({});
    expect([percent, readiness, weakestDomain, days]).toEqual([null, 0, null, []]);
    expect(domains[0]).toMatchObject({ questions: 2, seen: 0, percent: null });
  });

  it("covers a task with 70% of its questions seen and 75% right", () => {
    const answers = [answerTo("n1", 1), answerTo("n2", 1), answerTo("s1", 0)];
    const { tasks } = progress({ answers });
    expect(tasks.map(t => [t.code, t.covered])).toEqual([
      ["1.1", true],
      ["2.1", false],
    ]);
    expect(progress({ answers: answers.slice(0, 1) }).tasks[0].covered).toBe(false);
  });

  it("ranks domains and concepts only with three answers", () => {
    const two = [answerTo("n1", 0), answerTo("n1", 1)];
    expect(progress({ answers: two }).weakestDomain).toBeNull();
    const three = [...two, answerTo("n1", 1)];
    expect(progress({ answers: three })).toMatchObject({
      weakestDomain: "net",
      weakestConcepts: [{ id: "cache", questions: 2, answers: 3, percent: 67 }],
    });
  });

  it("ignores the answers to a question no longer published", () => {
    const questions = DEMO.questions.slice(1);
    expect(progress({ questions, answers: [answerTo("n1", 0)] })).toMatchObject({
      answers: 0,
      mistakes: 0,
    });
  });

  it("splits the answers by day and by task", () => {
    const yesterday = at("2027-01-09T22:30:00Z"); // 23:30 in Rome
    const { days, today } = progress({
      answers: [
        answerTo("n1", 0, { sessionId: "a", answeredAt: yesterday, endedAt: yesterday }),
        answerTo("n1", 1),
        answerTo("s1", null),
      ],
    });
    expect(days).toEqual([
      { day: "2027-01-09", total: 1, correct: 0, pending: 0, percent: 0, domains: { net: 1 } },
      {
        day: "2027-01-10",
        total: 2,
        correct: 1,
        pending: 1,
        percent: 100,
        domains: { net: 1, sec: 1 },
      },
    ]);
    expect(today).toMatchObject({ sessions: 1, total: 2 });
    expect(today.tasks.map(t => t.code)).toEqual(["1.1", "2.1"]);
  });
});

describe("the plan", () => {
  const exam = (day: string, setAt = "2027-01-01T12:00:00Z") => ({ day, setAt: at(setAt) });

  it("goes through the phases as the exam gets closer", () => {
    const phaseOn = (day: string) => progress({ exam: exam(day) }).plan?.phase;
    expect(phaseOn("2027-02-04")).toBe("coverage");
    expect(phaseOn("2027-02-03")).toBe("mocks");
    expect(phaseOn("2027-01-20")).toBe("consolidation");
    expect(progress({ exam: exam("2027-01-08") }).plan?.daysLeft).toBe(-2);
  });

  it("expects every task covered 25 days before the exam", () => {
    const expected = (day: string) => progress({ exam: exam(day) }).plan?.tasksExpected;
    expect(expected("2027-02-04")).toBe(2);
    expect(expected("2027-02-13")).toBe(1); // halfway through the coverage phase
    expect(progress({ exam: exam("2027-03-20", NOW.toISOString()) }).plan?.tasksExpected).toBe(0);
  });

  it("projects the result only in the last three weeks", () => {
    const answers = [answerTo("n1", 1), answerTo("n2", 0)];
    expect(progress({ answers, exam: exam("2027-01-31") }).plan?.projectedPercent).toBe(50);
    expect(progress({ answers, exam: exam("2027-02-01") }).plan?.projectedPercent).toBeNull();
  });
});

/** Until the old interface goes away, both must tell the learner the same. */
it("agrees with the calculations of the current app", () => {
  const bank = buildBank(saaC03);
  const day = (n: number) => new Date(Date.UTC(2027, 0, n));
  const now = day(20);
  let old = EMPTY_PROGRESS;
  const answers: StudyAnswer[] = [];

  for (let n = 1; n <= 8; n += 1) {
    const set = saaC03.questions.slice(n * 20, n * 20 + 40);
    const isRight = (i: number) => (i * n) % 5 !== 0;
    const picked = Object.fromEntries(
      set.map((q, i) => [q.id, isRight(i) ? q.a : [q.o.length - 1]]),
    );
    const kind = n === 3 ? "exam" : "practice";
    old = recordSession(old, kind, { set, picked, flags: {} }, day(n).getTime());
    for (const [i, q] of set.entries()) {
      answers.push({
        sessionId: `s${n}`,
        kind,
        startedAt: day(n),
        endedAt: day(n),
        answeredAt: day(n),
        questionId: q.id,
        domain: q.d,
        task: saaC03.tasks[q.id] ?? null,
        score: isRight(i) ? 1 : 0,
      });
    }
  }

  const progressNow = computeProgress({
    domains: saaC03.domains,
    tasks: Object.keys(saaC03.taskLabels),
    questions: saaC03.questions.map(q => ({
      id: q.id,
      domain: q.d,
      task: saaC03.tasks[q.id] ?? null,
      concepts: bank.conceptIndex.byId[q.id] ?? [],
    })),
    answers,
    exam: { day: "2027-03-20", setAt: day(1) },
    deck: [],
    timeZone: "UTC",
    now,
  });

  const sums = totals(bank, domainStats(bank, old.hist), old.hist);
  expect(progressNow).toMatchObject({
    readiness: sums.readiness,
    answers: sums.seen,
    correct: sums.correct,
    seen: sums.touched,
    weakestDomain: sums.weak,
    mistakes: Object.values(old.hist).filter(h => h.wrong).length,
  });
  expect(progressNow.tasks.map(t => [t.code, t.seen, t.covered])).toEqual(
    taskStats(bank, old.hist).map(t => [t.k, t.seen, t.done]),
  );

  const examDate = { date: Date.UTC(2027, 2, 20), setOn: day(1).getTime() };
  const plan = computePlan(bank, examDate, old.hist, old.logs, 0, now.getTime())!;
  expect(progressNow.plan).toMatchObject({
    daysLeft: plan.daysLeft,
    phase: plan.phase.id,
    tasksCovered: plan.tasksDone,
    tasksExpected: plan.tasksTarget,
    newPerDay: plan.perDay,
    currentPercent: plan.current,
    projectedPercent: plan.projected,
    isImproving: plan.trendUp,
    daysSinceMockExam: plan.daysSinceMock,
  });
  expect(progressNow.plan?.answersPerDay).toBeCloseTo(plan.rate);
});
