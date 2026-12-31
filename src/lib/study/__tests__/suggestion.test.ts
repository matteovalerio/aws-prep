import { describe, expect, it } from "vitest";
import type { StudyPlan } from "../plan";
import { computeProgress, type StudyProgress, type TaskProgress } from "../progress";
import { suggestToday } from "../suggestion";

const EXAM_LENGTH = 65;

const task = (code: string, seen: number, extra: Partial<TaskProgress> = {}): TaskProgress => ({
  code,
  questions: 20,
  seen,
  answers: seen,
  correct: seen,
  percent: seen ? 100 : null,
  covered: false,
  ...extra,
});

const empty = computeProgress({
  domains: [],
  tasks: [],
  questions: [],
  answers: [],
  exam: { day: "2027-03-01", setAt: new Date("2027-01-01T12:00:00Z") },
  deck: [],
  timeZone: "Europe/Rome",
  now: new Date("2027-01-10T12:00:00Z"),
});

const suggest = (
  progress: Partial<StudyProgress>,
  plan: Partial<StudyPlan> | null = {},
): ReturnType<typeof suggestToday> =>
  suggestToday(
    { ...empty, answers: 30, ...progress, plan: plan && { ...empty.plan!, ...plan } },
    EXAM_LENGTH,
  );

describe("what to do today", () => {
  it("starts a new learner with ten questions, whatever the phase", () => {
    expect(suggest({ answers: 0 }, { phase: "mocks" })).toEqual({ kind: "intro", length: 10 });
  });

  it("proposes the task seen the least, at the pace of the plan", () => {
    const tasks = [task("1.1", 5), task("1.2", 2), task("1.3", 20, { covered: true })];
    expect(suggest({ tasks }, { newPerDay: 8 })).toMatchObject({
      kind: "task",
      task: { code: "1.2" },
      length: 8,
      coverageLength: 12,
    });
    expect(suggest({ tasks }, { newPerDay: 1 })).toMatchObject({ length: 5 });
    expect(suggest({ tasks }, { newPerDay: 90 })).toMatchObject({
      length: 20,
      coverageLength: null,
    });
  });

  it("does not offer to cover a task that only needs better answers", () => {
    const tasks = [task("1.1", 20, { percent: 40 })];
    expect(suggest({ tasks }, null)).toMatchObject({ kind: "task", coverageLength: null });
  });

  it("skips the tasks without questions", () => {
    expect(suggest({ tasks: [task("1.1", 0, { questions: 0 })] })).toMatchObject({
      kind: "practice",
    });
  });

  it("goes on without an exam date, or after the exam", () => {
    const tasks = [task("1.1", 0)];
    expect(suggest({ tasks }, null)).toMatchObject({ kind: "task", length: 10 });
    expect(suggest({ tasks }, { daysLeft: -3, phase: "consolidation" })).toMatchObject({
      kind: "task",
      length: 10,
    });
  });

  it("turns to the mistakes once every task is covered", () => {
    const tasks = [task("1.1", 20, { covered: true })];
    expect(suggest({ tasks, mistakes: 50 })).toEqual({ kind: "mistakes", length: 20 });
    expect(suggest({ tasks, mistakes: 0 })).toEqual({ kind: "practice", length: 10 });
  });

  it("alternates full mock exams and mistakes", () => {
    const after = (daysSinceMockExam: number | null) =>
      suggest({ mistakes: 3 }, { phase: "mocks", daysSinceMockExam }).kind;
    expect([null, 0, 1, 2].map(after)).toEqual(["exam", "mistakes", "mistakes", "exam"]);
  });

  it("proposes no new topics in the last days", () => {
    const tasks = [task("1.1", 0)];
    const last = { phase: "consolidation" } as const;
    expect(suggest({ tasks, mistakes: 2 }, last).kind).toBe("mistakes");
    expect(suggest({ tasks, dueCards: 4 }, last)).toEqual({ kind: "flashcards", length: 4 });
    expect(suggest({ tasks }, last).kind).toBe("practice");
  });
});
