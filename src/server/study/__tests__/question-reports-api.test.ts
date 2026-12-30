import { eq } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/study-sessions/[id]/questions/[position]/reports/route";
import { MAX_REPORT_DETAILS } from "@/lib/study/question-reports";
import type { SessionQuestion } from "@/lib/study/session";
import { createTestAuth, signIn } from "../../auth/__tests__/sign-in";
import { questionReport, questionVersion, studySessionQuestion, user } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import {
  answer,
  certificationId,
  context,
  exam,
  finish,
  getQuestion,
  getResult,
  practice,
  saveDemoCertification,
  send,
  started,
  WRONG,
} from "./study-client";

let db: Database;
let app: ReturnType<typeof createTestAuth>;
let ada: Headers;

vi.mock("../../auth/auth", async original => ({
  ...(await original<typeof import("../../auth/auth")>()),
  getAuth: () => app.auth,
}));
vi.mock("../../db/client", () => ({ getDatabase: () => db }));

const START = "2027-01-10T10:00:00Z";
const setClock = (time: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(time) });

beforeAll(async () => {
  db = await createTestDatabase();
  app = createTestAuth(db);
  await saveDemoCertification(db);
});

beforeEach(async () => {
  setClock(START);
  await db.delete(user);
  ada = await signIn(app, "ada@example.com");
});

afterEach(() => {
  vi.useRealTimers();
});

const typo = { reason: "typo_or_translation", notify: false };

const report = (headers: Headers, id: string, position: number, body: unknown = typo) =>
  POST(send("POST", headers, body), context({ id, position: String(position) }));

const savedReports = () => db.select().from(questionReport);

const reportEveryQuestion = async (id: string) => {
  for (let position = 1; position <= 10; position += 1) {
    expect((await report(ada, id, position)).status).toBe(200);
  }
};

describe("reporting a question", () => {
  it("saves every field, with the original ids of the proposed options", async () => {
    const { id } = await started(ada, practice);
    const shown: SessionQuestion = await (await answer(ada, id, 1, WRONG)).json();
    const { options } = shown.content as { options: { id: string; text: string }[] };

    const response = await report(ada, id, 1, {
      reason: "wrong_solution",
      proposedAnswer: [options.find(o => o.text === WRONG)!.id],
      details: "  See the docs  ",
      notify: true,
    });
    expect(response.status).toBe(200);

    const [learner] = await db.select().from(user);
    const [asked] = await db
      .select()
      .from(studySessionQuestion)
      .where(eq(studySessionQuestion.position, 1));
    expect(await savedReports()).toEqual([
      {
        id: (await response.json()).id,
        userId: learner.id,
        certificationId,
        questionId: asked.questionId,
        version: 1,
        reason: "wrong_solution",
        proposedAnswer: ["b"],
        details: "See the docs",
        notify: true,
        status: "open",
        reply: null,
        createdAt: new Date(START),
      },
    ]);
  });

  it("needs only a reason and whether to notify", async () => {
    const { id } = await started(ada, practice);
    expect((await report(ada, id, 1)).status).toBe(200);
    expect(await savedReports()).toMatchObject([{ proposedAnswer: null, details: "" }]);
  });

  it("keeps the version the learner saw, even after a new one is published", async () => {
    const { id } = await started(ada, practice);
    await db.update(questionVersion).set({ status: "retired" });
    const retired = await db.select().from(questionVersion);
    await db
      .insert(questionVersion)
      .values(retired.map(old => ({ ...old, version: 2, status: "published" as const })));
    try {
      expect((await report(ada, id, 1)).status).toBe(200);
      expect(await savedReports()).toMatchObject([{ version: 1 }]);
    } finally {
      await db.delete(questionVersion).where(eq(questionVersion.version, 2));
      await db.update(questionVersion).set({ status: "published" });
    }
  });

  it("does not change the question or the result", async () => {
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, WRONG);
    const question = await (await getQuestion(ada, id, 1)).json();
    await report(ada, id, 1);
    expect(await (await getQuestion(ada, id, 1)).json()).toEqual(question);

    await finish(ada, id, "submit");
    const result = await (await getResult(ada, id)).json();
    expect((await report(ada, id, 1, { ...typo, reason: "wrong_solution" })).status).toBe(200);
    expect(await (await getResult(ada, id)).json()).toEqual(result);
  });

  it("reveals nothing during a mock exam", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, WRONG);
    const response = await report(ada, id, 1);
    expect(Object.keys(await response.json())).toEqual(["id"]);
  });

  it("refuses a question that cannot be opened yet", async () => {
    const { id } = await started(ada, practice);
    expect((await report(ada, id, 2)).status).toBe(409);
    expect((await report(ada, id, 99)).status).toBe(404);
  });

  it.each([
    ["an unknown reason", { ...typo, reason: "boring" }],
    ["no reason", { notify: false }],
    ["an option that does not exist", { ...typo, proposedAnswer: ["9"] }],
    ["an original option id", { ...typo, proposedAnswer: ["a"] }],
    ["too many details", { ...typo, details: "x".repeat(MAX_REPORT_DETAILS + 1) }],
    ["a character the database cannot store", { ...typo, details: "a\0b" }],
    ["a status", { ...typo, status: "closed" }],
  ])("refuses %s", async (_, body) => {
    const { id } = await started(ada, practice);
    expect((await report(ada, id, 1, body)).status).toBe(400);
    expect(await savedReports()).toEqual([]);
  });

  it("works only for the learner of the session", async () => {
    const { id } = await started(ada, practice);
    expect((await report(new Headers(), id, 1)).status).toBe(401);
    const bob = await signIn(app, "bob@example.com");
    expect((await report(bob, id, 1)).status).toBe(404);
    expect(await savedReports()).toEqual([]);
  });
});

describe("repeated reports", () => {
  it("are refused for the same reason until the first is closed", async () => {
    const { id } = await started(ada, practice);
    await report(ada, id, 1);
    const repeated = await report(ada, id, 1);
    expect(repeated.status).toBe(409);
    expect((await repeated.json()).issues).toEqual([{ path: "reason", code: "already_reported" }]);
    expect((await report(ada, id, 1, { ...typo, reason: "outdated" })).status).toBe(200);

    await db.update(questionReport).set({ status: "in_review" });
    expect((await report(ada, id, 1)).status).toBe(409);
    await db.update(questionReport).set({ status: "closed" });
    expect((await report(ada, id, 1)).status).toBe(200);
  });

  it("are limited to 10 per hour for each learner", async () => {
    const { id } = await started(ada, exam);
    await reportEveryQuestion(id);

    const another = { ...typo, reason: "outdated" };
    expect((await report(ada, id, 1, another)).status).toBe(429);
    expect(await savedReports()).toHaveLength(10);
    const bob = await signIn(app, "bob@example.com");
    const { id: sessionOfBob } = await started(bob, practice);
    expect((await report(bob, sessionOfBob, 1)).status).toBe(200);

    setClock("2027-01-10T11:00:00Z");
    expect((await report(ada, id, 1, another)).status).toBe(200);
  });

  it("are recognized even over the limit", async () => {
    const { id } = await started(ada, exam);
    await reportEveryQuestion(id);
    expect((await report(ada, id, 10)).status).toBe(409);
  });
});
