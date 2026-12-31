import { and, eq } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as readStats } from "@/app/api/admin/question-stats/route";
import { PATCH as savePreferences } from "@/app/api/preferences/route";
import { GET as readProgress } from "@/app/api/progress/route";
import type { StudyProgress } from "@/lib/study/progress";
import type { VersionStats } from "@/lib/study/question-stats";
import type { SessionResult, SessionSummary } from "@/lib/study/results";
import type { SessionQuestion } from "@/lib/study/session";
import { createTestAuth, ORIGIN, signIn } from "../../auth/__tests__/sign-in";
import { questionVersion, studySessionQuestion, user, userExamDate } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import {
  answer,
  certificationId,
  exam,
  finish,
  getQuestion,
  getResult,
  listSessions,
  practice,
  RIGHT,
  saveDemoCertification,
  started,
  update,
  version,
  WRONG,
} from "./study-client";

const EXPLANATION = "SECRET explanation";

let db: Database;
let app: ReturnType<typeof createTestAuth>;
let ada: Headers;

vi.mock("../../auth/auth", async original => ({
  ...(await original<typeof import("../../auth/auth")>()),
  getAuth: () => app.auth,
}));
vi.mock("../../db/client", () => ({ getDatabase: () => db }));

beforeAll(async () => {
  db = await createTestDatabase();
  app = createTestAuth(db);
  await saveDemoCertification(db);
});

beforeEach(async () => {
  await db.delete(user);
  ada = await signIn(app, "ada@example.com");
});

afterEach(() => {
  vi.useRealTimers();
});

const setClock = (time: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(time) });

const getProgress = (headers: Headers, timeZone = "Europe/Rome", certification = certificationId) =>
  readProgress(
    new Request(
      `${ORIGIN}/api/progress?${new URLSearchParams({ certificationId: certification, timeZone })}`,
      { headers },
    ),
  );

const progressOf = async (headers: Headers, timeZone?: string): Promise<StudyProgress> =>
  (await getProgress(headers, timeZone)).json();

const getStats = (headers: Headers, questionId: string) =>
  readStats(
    new Request(
      `${ORIGIN}/api/admin/question-stats?${new URLSearchParams({ certificationId, questionId })}`,
      { headers },
    ),
  );

const savedQuestion = async (sessionId: string, position: number) => {
  const [row] = await db
    .select()
    .from(studySessionQuestion)
    .where(
      and(
        eq(studySessionQuestion.sessionId, sessionId),
        eq(studySessionQuestion.position, position),
      ),
    );
  return row;
};

describe("the outcome of an answer", () => {
  it("comes with the answer in practice, and again after a reload", async () => {
    const { id } = await started(ada, practice);
    expect((await (await getQuestion(ada, id, 1)).json()).outcome).toBeNull();

    const saved: SessionQuestion = await (await answer(ada, id, 1, WRONG)).json();
    const { options } = saved.content as { options: { id: string; text: string }[] };
    expect(saved.outcome).toEqual({
      grading: "graded",
      score: 0,
      solution: { correct: [options.find(o => o.text === RIGHT)!.id] },
      explanation: EXPLANATION,
      takeaway: "SECRET takeaway",
    });
    expect(await (await getQuestion(ada, id, 1)).json()).toEqual(saved);
    expect((await (await getQuestion(ada, id, 2)).json()).outcome).toBeNull();
  });

  it("stays unknown in a mock exam until it is submitted", async () => {
    const { id } = await started(ada, exam);
    const answers = [await answer(ada, id, 1, RIGHT), await answer(ada, id, 2, WRONG)];
    const reads = [await getQuestion(ada, id, 1), await getQuestion(ada, id, 2)];
    for (const response of [...answers, ...reads]) {
      const text = await response.text();
      expect(text).not.toContain("SECRET");
      expect(text).not.toContain("score");
      expect((JSON.parse(text) as SessionQuestion).outcome).toBeNull();
    }
    expect((await getResult(ada, id)).status).toBe(409);
    expect((await progressOf(ada)).answers).toBe(0);
    expect(await (await listSessions(ada)).json()).toEqual([]);

    await finish(ada, id, "submit");
    const scores = [];
    for (const position of [1, 2, 3]) {
      const shown: SessionQuestion = await (await getQuestion(ada, id, position)).json();
      expect(shown.outcome?.explanation).toBe(EXPLANATION);
      scores.push(shown.outcome?.score);
    }
    expect(scores).toEqual([1, 0, 0]);
  });

  it("follows the last answer of a mock exam", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, WRONG);
    await answer(ada, id, 1, RIGHT);
    expect(await savedQuestion(id, 1)).toMatchObject({ grading: "graded", score: 1 });
    await update(ada, id, 1, { answer: null });
    expect(await savedQuestion(id, 1)).toMatchObject({ grading: null, score: null });
  });

  it("never comes for an exam left before submitting it", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, RIGHT);
    await finish(ada, id, "quit");
    expect((await getQuestion(ada, id, 1)).status).toBe(409);
    expect((await getResult(ada, id)).status).toBe(409);
  });

  it("cannot be declared by the browser", async () => {
    const { id } = await started(ada, practice);
    expect((await update(ada, id, 1, { answer: ["1"], score: 1 })).status).toBe(400);
  });
});

describe("the time spent on a question", () => {
  it("goes from opening it to the answer, adding the changes in a mock exam", async () => {
    setClock("2027-01-10T10:00:00Z");
    ada = await signIn(app, "ada@example.com");
    const { id } = await started(ada, exam);
    await getQuestion(ada, id, 1);
    setClock("2027-01-10T10:00:30Z");
    await update(ada, id, 1, { answer: ["1"] });
    setClock("2027-01-10T10:05:00Z");
    await getQuestion(ada, id, 1);
    setClock("2027-01-10T10:05:10Z");
    await update(ada, id, 1, { answer: ["2"] });
    expect((await savedQuestion(id, 1)).secondsSpent).toBe(40);
  });

  it("is unknown for a question answered without opening it", async () => {
    const { id } = await started(ada, practice);
    await update(ada, id, 1, { answer: ["1"] });
    expect((await savedQuestion(id, 1)).secondsSpent).toBeNull();
  });
});

describe("the result of a session", () => {
  it("counts the questions left blank in a mock exam as wrong", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, RIGHT);
    await answer(ada, id, 2, WRONG);
    await update(ada, id, 3, { flagged: true });
    await finish(ada, id, "submit");

    const result: SessionResult = await (await getResult(ada, id)).json();
    expect(result).toMatchObject({
      id,
      kind: "exam",
      passMark: 70,
      total: 10,
      correct: 1,
      pending: 0,
      percent: 10,
    });
    expect(result.domains.map(d => [d.key, d.total])).toEqual([
      ["net", 6],
      ["sec", 4],
    ]);
    expect(result.questions).toHaveLength(10);
    expect(result.questions[2]).toMatchObject({ answered: false, flagged: true, score: 0 });
  });

  it("has only the answered questions of a practice session left halfway", async () => {
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, RIGHT);
    await finish(ada, id, "quit");
    expect(await (await getResult(ada, id)).json()).toMatchObject({ total: 1, percent: 100 });
    expect((await getQuestion(ada, id, 1)).status).toBe(200);
    expect((await getQuestion(ada, id, 2)).status).toBe(409);
  });

  it("shows each question as the learner saw it, even after a new version", async () => {
    const { id } = await started(ada, { kind: "exam", length: 5 });
    await finish(ada, id, "submit");
    const before: SessionResult = await (await getResult(ada, id)).json();
    const seen = before.questions[0].prompt;
    const questionId = seen.replace("Prompt of ", "");

    const published = eq(questionVersion.questionId, questionId);
    await db.update(questionVersion).set({ status: "retired" }).where(published);
    await db
      .insert(questionVersion)
      .values({ ...version(questionId), version: 2, prompt: "A new prompt" });

    const after: SessionResult = await (await getResult(ada, id)).json();
    const review: SessionQuestion = await (await getQuestion(ada, id, 1)).json();
    await db.delete(questionVersion).where(and(published, eq(questionVersion.version, 2)));
    await db.update(questionVersion).set({ status: "published" }).where(published);

    expect(after.questions[0].prompt).toBe(seen);
    expect(review).toMatchObject({ prompt: seen, outcome: { explanation: EXPLANATION } });
  });

  it("leaves an answer not evaluated yet out of the percentage", async () => {
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, RIGHT);
    await answer(ada, id, 2, RIGHT);
    await answer(ada, id, 3, RIGHT);
    const at = (position: number) =>
      and(eq(studySessionQuestion.sessionId, id), eq(studySessionQuestion.position, position));
    await db.update(studySessionQuestion).set({ grading: "pending", score: null }).where(at(2));
    await db.update(studySessionQuestion).set({ score: 0.5 }).where(at(3));
    await finish(ada, id, "submit");
    expect(await (await getResult(ada, id)).json()).toMatchObject({
      total: 3,
      correct: 1,
      pending: 1,
      percent: 75,
    });
  });
});

it("keeps every session, from the latest", async () => {
  const ids = [];
  for (let i = 0; i < 14; i += 1) {
    const { id } = await started(ada, { ...practice, length: 1 });
    await answer(ada, id, 1, i === 13 ? WRONG : RIGHT);
    await finish(ada, id, "submit");
    ids.unshift(id);
  }
  const sessions: SessionSummary[] = await (await listSessions(ada)).json();
  expect(sessions.map(s => s.id)).toEqual(ids);
  expect(sessions[0]).toMatchObject({ kind: "practice", total: 1, correct: 0, percent: 0 });
});

describe("progress", () => {
  it("comes from the saved answers", async () => {
    const { id } = await started(ada, { ...practice, length: 20 });
    for (let position = 1; position <= 20; position += 1) {
      await answer(ada, id, position, position === 1 ? WRONG : RIGHT);
    }
    await finish(ada, id, "submit");
    expect(await progressOf(ada)).toMatchObject({
      questions: 20,
      seen: 20,
      answers: 20,
      correct: 19,
      percent: 95,
      mistakes: 1,
      today: { sessions: 1, total: 20, correct: 19 },
      plan: null,
    });
  });

  it("uses the day of the learner's time zone", async () => {
    setClock("2027-01-10T23:30:00Z");
    ada = await signIn(app, "ada@example.com");
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, RIGHT);
    await finish(ada, id, "submit");
    await db.insert(userExamDate).values({
      userId: (await db.select().from(user))[0].id,
      certificationId,
      examDate: "2027-01-21",
    });

    const rome = await progressOf(ada, "Europe/Rome");
    expect([rome.days[0].day, rome.plan?.daysLeft]).toEqual(["2027-01-11", 10]);
    const newYork = await progressOf(ada, "America/New_York");
    expect([newYork.days[0].day, newYork.plan?.daysLeft]).toEqual(["2027-01-10", 11]);
  });

  it("restarts the plan only when the exam date changes", async () => {
    const chooseDate = (examDate: string) =>
      savePreferences(
        new Request(`${ORIGIN}/api/preferences`, {
          method: "PATCH",
          headers: ada,
          body: JSON.stringify({ examDates: { [certificationId]: examDate } }),
        }),
      );
    const startOfPlan = async () => (await db.select().from(userExamDate))[0].setAt;

    await chooseDate("2027-03-01");
    const first = await startOfPlan();
    await chooseDate("2027-03-01");
    expect(await startOfPlan()).toEqual(first);
    await chooseDate("2027-03-02");
    expect((await startOfPlan()).getTime()).toBeGreaterThan(first.getTime());
  });

  it("rejects an unknown time zone or certification", async () => {
    expect((await getProgress(ada, "Mars/Olympus")).status).toBe(400);
    expect((await getProgress(ada, "UTC", "missing")).status).toBe(400);
    expect((await listSessions(ada, "")).status).toBe(400);
  });
});

describe("the statistics of a question", () => {
  const admin = async () => {
    const headers = await signIn(app, "admin@example.com");
    await db.update(user).set({ role: "admin" }).where(eq(user.email, "admin@example.com"));
    return headers;
  };

  it("say how often each option was chosen", async () => {
    const { id } = await started(ada, { ...practice, length: 20 });
    for (let position = 1; position <= 20; position += 1) await answer(ada, id, position, WRONG);
    await finish(ada, id, "submit");
    const again = await started(ada, { ...practice, length: 20 });
    for (let position = 1; position <= 20; position += 1) {
      await answer(ada, again.id, position, RIGHT);
    }
    const headers = await admin();
    const beforeTheEnd: VersionStats[] = await (await getStats(headers, "q3")).json();
    expect(beforeTheEnd[0]).toMatchObject({ answers: 1, correctPercent: 0 });

    await finish(ada, again.id, "submit");
    expect(await (await getStats(headers, "q3")).json()).toEqual([
      {
        version: 1,
        status: "published",
        answers: 2,
        pending: 0,
        correctPercent: 50,
        items: [
          { id: "a", chosen: 1, percent: 50 },
          { id: "b", chosen: 1, percent: 50 },
          { id: "c", chosen: 0, percent: 0 },
        ],
      },
    ]);
  });

  it("include a mock exam that ran out of time with nobody connected", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, RIGHT);
    const { questionId } = await savedQuestion(id, 1);
    const headers = await admin();
    const answersNow = async () => {
      const [stats]: VersionStats[] = await (await getStats(headers, questionId)).json();
      return stats.answers;
    };
    expect(await answersNow()).toBe(0);
    setClock(new Date(Date.now() + 21 * 60_000).toISOString());
    expect(await answersNow()).toBe(1);
  });

  it("are only for admins", async () => {
    expect((await getStats(new Headers(), "q3")).status).toBe(401);
    expect((await getStats(ada, "q3")).status).toBe(403);
    expect((await getStats(await admin(), "missing")).status).toBe(404);
    expect((await getStats(await admin(), "\u0000")).status).toBe(400);
  });
});

describe("access", () => {
  it("answers 401 without a session", async () => {
    const nobody = new Headers();
    const responses = [
      await getResult(nobody, "00000000-0000-4000-8000-000000000000"),
      await listSessions(nobody),
      await getProgress(nobody),
    ];
    expect(responses.map(r => r.status)).toEqual([401, 401, 401]);
  });

  it("does not show the results of another user", async () => {
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, RIGHT);
    await finish(ada, id, "submit");
    const bob = await signIn(app, "bob@example.com");
    expect((await getResult(bob, id)).status).toBe(404);
    expect(await (await listSessions(bob)).json()).toEqual([]);
    expect((await progressOf(bob)).answers).toBe(0);
  });
});
