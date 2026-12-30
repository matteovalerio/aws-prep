import { and, eq } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as end } from "@/app/api/study-sessions/[id]/end/route";
import {
  GET as readQuestion,
  PATCH,
} from "@/app/api/study-sessions/[id]/questions/[position]/route";
import { GET as readSession } from "@/app/api/study-sessions/[id]/route";
import { GET as readCurrent } from "@/app/api/study-sessions/current/route";
import { POST as create } from "@/app/api/study-sessions/route";
import type { SessionQuestion, SessionState } from "@/lib/study/session";
import { createTestAuth, ORIGIN, signIn } from "../../auth/__tests__/sign-in";
import {
  certification,
  domain,
  question,
  questionVersion,
  studySession,
  studySessionQuestion,
  user,
} from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";

const certificationId = "demo-01";
const WRONG = "wrong";
const RIGHT = "right";
const SECRETS = /SECRET|solution|explanation|takeaway|correct/i;

let db: Database;
let app: ReturnType<typeof createTestAuth>;
let ada: Headers;

vi.mock("../../auth/auth", async original => ({
  ...(await original<typeof import("../../auth/auth")>()),
  getAuth: () => app.auth,
}));
vi.mock("../../db/client", () => ({ getDatabase: () => db }));

/** 12 network and 8 security questions, for an exam weighted 60/40. The right option is
    always "a", as in the questions written so far. */
async function saveDemoCertification() {
  await db.insert(certification).values({
    id: certificationId,
    code: "DEMO-01",
    vendor: "Demo",
    locale: "en",
    name: "Demo certification",
    passMark: 70,
    examQuestions: 10,
    examMinutes: 20,
    mockLengths: [5, 10],
    scoringNote: "",
    facts: "",
  });
  const shared = { certificationId, label: "", fullName: "", tint: "" };
  await db.insert(domain).values([
    { ...shared, key: "net", position: 0, weight: 60 },
    { ...shared, key: "sec", position: 1, weight: 40 },
  ]);
  const ids = Array.from({ length: 20 }, (_, i) => `q${i}`);
  await db
    .insert(question)
    .values(
      ids.map((id, i) => ({ certificationId, id, domainKey: i < 12 ? "net" : "sec", level: 1 })),
    );
  await db.insert(questionVersion).values(ids.map(id => version(id)));
}

const version = (questionId: string) => ({
  certificationId,
  questionId,
  version: 1,
  status: "published" as const,
  type: "single-choice",
  prompt: `Prompt of ${questionId}`,
  content: {
    options: [
      { id: "a", text: RIGHT },
      { id: "b", text: WRONG },
      { id: "c", text: "also wrong" },
    ],
  },
  solution: { correct: ["a"] },
  explanation: "SECRET explanation",
  takeaway: "SECRET takeaway",
});

beforeAll(async () => {
  db = await createTestDatabase();
  app = createTestAuth(db);
  await saveDemoCertification();
});

beforeEach(async () => {
  await db.delete(user);
  ada = await signIn(app, "ada@example.com");
});

afterEach(() => {
  vi.useRealTimers();
});

const url = `${ORIGIN}/api/study-sessions`;
const context = (params: object) => ({ params: Promise.resolve(params) });

const send = (method: string, headers: Headers, body: unknown) =>
  new Request(url, { method, headers, body: JSON.stringify(body) });

const start = (headers: Headers, body: object) =>
  create(send("POST", headers, { certificationId, ...body }));

const practice = { kind: "practice", length: 3 };
const exam = { kind: "exam", length: 10 };

async function started(headers: Headers, body: object): Promise<SessionState> {
  const response = await start(headers, body);
  expect(response.status).toBe(200);
  return response.json();
}

const get = (headers: Headers, id: string) =>
  readSession(new Request(url, { headers }), context({ id }));

const current = (headers: Headers, query = `?certificationId=${certificationId}`) =>
  readCurrent(new Request(`${url}/current${query}`, { headers }));

const getQuestion = (headers: Headers, id: string, position: number | string) =>
  readQuestion(new Request(url, { headers }), context({ id, position: String(position) }));

const update = (headers: Headers, id: string, position: number, body: unknown) =>
  PATCH(send("PATCH", headers, body), context({ id, position: String(position) }));

const finish = (headers: Headers, id: string, action: string) =>
  end(send("POST", headers, { action }), context({ id }));

/** Answers as a learner would, looking for the option with that text. */
async function answer(headers: Headers, id: string, position: number, text: string) {
  const shown: SessionQuestion = await (await getQuestion(headers, id, position)).json();
  const { options } = shown.content as { options: { id: string; text: string }[] };
  return update(headers, id, position, { answer: [options.find(o => o.text === text)!.id] });
}

const wait = (minutes: number) => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + minutes * 60_000 });
};

describe("starting a session", () => {
  it("follows the weights of the certification in a mock exam", async () => {
    const { id, questions, secondsLeft } = await started(ada, exam);
    expect(questions).toHaveLength(10);
    expect(secondsLeft).toBe(20 * 60);

    const domains: string[] = [];
    for (let position = 1; position <= 10; position += 1) {
      domains.push((await (await getQuestion(ada, id, position)).json()).domain);
    }
    expect(domains.filter(d => d === "net")).toHaveLength(6);
  });

  it("gives a shorter mock exam less time", async () => {
    expect((await started(ada, { ...exam, length: 5 })).secondsLeft).toBe(10 * 60);
  });

  it("answers 409 while another session is open", async () => {
    await started(ada, practice);
    const response = await start(ada, exam);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "conflict" });
  });

  it("shows only published questions", async () => {
    const retired = eq(questionVersion.questionId, "q0");
    await db.update(questionVersion).set({ status: "retired" }).where(retired);
    const { questions } = await started(ada, { ...practice, length: 20 });
    await db.update(questionVersion).set({ status: "published" }).where(retired);
    expect(questions).toHaveLength(19);
  });

  it.each([
    [{ kind: "exam", length: 7 }, "length"],
    [{ kind: "practice", length: 0 }, "length"],
    [{ kind: "surprise" }, "kind"],
    [{ ...practice, userId: "someone-else" }, ""],
    [{ ...practice, certificationId: "missing" }, "certificationId"],
    [{ ...practice, certificationId: "\u0000" }, "certificationId"],
    [{ ...practice, domains: ["missing"] }, ""],
    [{ kind: "coverage", task: "\u0000" }, ""],
    [{ kind: "mistakes" }, ""],
  ])("rejects %j", async (body, path) => {
    const response = await start(ada, body);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_input", issues: [{ path }] });
  });
});

describe("questions", () => {
  it("never reveal the solution, not even through the ids of the options", async () => {
    const firstIds = new Set<string>();
    const { id } = await started(ada, { ...practice, length: 20 });
    for (let position = 1; position <= 20; position += 1) {
      const response = await getQuestion(ada, id, position);
      const text = await response.text();
      expect(text).not.toMatch(SECRETS);
      const { content } = JSON.parse(text);
      expect(content.options.map((o: { id: string }) => o.id)).toEqual(["1", "2", "3"]);
      firstIds.add(content.options[0].text);

      const saved = await answer(ada, id, position, position % 2 ? RIGHT : WRONG);
      expect(await saved.text()).not.toMatch(SECRETS);
    }
    // One order for all would make the position give the solution away.
    expect(firstIds.size).toBeGreaterThan(1);
    expect(await (await get(ada, id)).text()).not.toMatch(SECRETS);
    expect(await (await finish(ada, id, "submit")).text()).not.toMatch(SECRETS);
  });

  it("keep the same options in the same order after a reload", async () => {
    const { id } = await started(ada, exam);
    const first = await (await getQuestion(ada, id, 4)).json();
    expect(await (await getQuestion(ada, id, 4)).json()).toEqual(first);
  });

  it("save the answer with the original ids and the version seen", async () => {
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, WRONG);
    const [row] = await db
      .select()
      .from(studySessionQuestion)
      .where(and(eq(studySessionQuestion.sessionId, id), eq(studySessionQuestion.position, 1)));
    expect(row).toMatchObject({ answer: ["b"], version: 1 });
  });

  it("come one at a time in practice", async () => {
    const { id } = await started(ada, practice);
    expect((await getQuestion(ada, id, 2)).status).toBe(409);
    expect((await update(ada, id, 2, { answer: ["1"] })).status).toBe(409);
    await answer(ada, id, 1, RIGHT);
    expect((await getQuestion(ada, id, 2)).status).toBe(200);
  });

  it("accept one final answer in practice, which can be sent again", async () => {
    const { id } = await started(ada, practice);
    await update(ada, id, 1, { answer: ["1"] });
    expect((await update(ada, id, 1, { answer: ["1"] })).status).toBe(200);
    expect((await update(ada, id, 1, { answer: ["2"] })).status).toBe(409);
    expect((await update(ada, id, 1, { answer: null })).status).toBe(409);
    expect((await update(ada, id, 1, { flagged: true })).status).toBe(200);
  });

  it("can be changed, cleared and flagged in a mock exam", async () => {
    const { id } = await started(ada, exam);
    await update(ada, id, 3, { answer: ["1"], flagged: true });
    await update(ada, id, 3, { answer: ["2"] });
    expect(await (await getQuestion(ada, id, 3)).json()).toMatchObject({
      answer: ["2"],
      flagged: true,
    });
    await update(ada, id, 3, { answer: null });
    const { questions }: SessionState = await (await get(ada, id)).json();
    expect(questions[2]).toEqual({ answered: false, flagged: true });
  });

  it.each([
    [{ answer: ["a"] }, "answer"],
    [{ answer: ["1", "2"] }, "answer"],
    [{ answer: "1" }, "answer"],
    [{ flagged: "yes" }, "flagged"],
    [{ correct: true }, ""],
  ])("reject %j", async (body, path) => {
    const { id } = await started(ada, practice);
    const response = await update(ada, id, 1, body);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_input", issues: [{ path }] });
  });

  it("reject a deeply nested answer", async () => {
    const { id } = await started(ada, practice);
    const body = `{"answer":${"[".repeat(5000)}${"]".repeat(5000)}}`;
    const request = new Request(url, { method: "PATCH", headers: ada, body });
    expect((await PATCH(request, context({ id, position: "1" }))).status).toBe(400);
  });

  it("answer 404 past the end and 400 for a position that is not a number", async () => {
    const { id } = await started(ada, exam);
    expect((await getQuestion(ada, id, 11)).status).toBe(404);
    expect((await getQuestion(ada, id, "x")).status).toBe(400);
  });
});

describe("leaving and coming back", () => {
  it("resumes the open session after a reload", async () => {
    expect(await (await current(ada)).json()).toBeNull();
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, RIGHT);
    expect(await (await current(ada)).json()).toMatchObject({
      id,
      status: "open",
      secondsLeft: null,
      questions: [{ answered: true }, { answered: false }, { answered: false }],
    });
  });

  it("keeps the answers of a practice session left halfway", async () => {
    const { id } = await started(ada, practice);
    await answer(ada, id, 1, WRONG);
    expect(await (await finish(ada, id, "quit")).json()).toMatchObject({ status: "completed" });

    const review = await started(ada, { kind: "mistakes" });
    expect(review.questions).toHaveLength(1);
  });

  it("forgets a mock exam left before submitting it", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, WRONG);
    expect(await (await finish(ada, id, "quit")).json()).toMatchObject({ status: "abandoned" });
    expect((await start(ada, { kind: "mistakes" })).status).toBe(400);
  });

  it("counts as mistakes the questions left blank in a submitted exam", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, RIGHT);
    await finish(ada, id, "submit");
    expect((await started(ada, { kind: "mistakes" })).questions).toHaveLength(9);
  });

  it("does not accept answers once the session has ended", async () => {
    const { id } = await started(ada, exam);
    await finish(ada, id, "submit");
    expect((await update(ada, id, 1, { answer: ["1"] })).status).toBe(409);
    expect((await getQuestion(ada, id, 1)).status).toBe(409);
  });
});

describe("the clock of a mock exam", () => {
  it("keeps running while the learner is away", async () => {
    const { id } = await started(ada, exam);
    wait(5);
    const { secondsLeft }: SessionState = await (await get(ada, id)).json();
    expect(secondsLeft).toBeGreaterThan(14 * 60);
    expect(secondsLeft).toBeLessThanOrEqual(15 * 60);
  });

  it("submits the exam as it is when time runs out", async () => {
    const { id } = await started(ada, exam);
    await answer(ada, id, 1, RIGHT);
    wait(21);
    expect((await update(ada, id, 2, { answer: ["1"] })).status).toBe(409);
    expect(await (await finish(ada, id, "quit")).json()).toMatchObject({
      status: "completed",
      secondsLeft: 0,
    });
    const [saved] = await db.select().from(studySession).where(eq(studySession.id, id));
    expect(saved.endedAt).toEqual(saved.expiresAt);
  });

  it("lets a new session start after an exam that ran out of time", async () => {
    await started(ada, exam);
    wait(21);
    expect(await (await current(ada)).json()).toBeNull();
    await started(ada, practice);
  });
});

describe("access", () => {
  const unknownId = "00000000-0000-4000-8000-000000000000";

  it("answers 401 without a session", async () => {
    const nobody = new Headers();
    const responses = [
      await start(nobody, practice),
      await current(nobody),
      await get(nobody, unknownId),
      await getQuestion(nobody, unknownId, 1),
      await update(nobody, unknownId, 1, { flagged: true }),
      await finish(nobody, unknownId, "quit"),
    ];
    expect(responses.map(r => r.status)).toEqual([401, 401, 401, 401, 401, 401]);
  });

  it("answers 404 for the session of another user", async () => {
    const { id } = await started(ada, exam);
    const bob = await signIn(app, "bob@example.com");
    const responses = [
      await get(bob, id),
      await getQuestion(bob, id, 1),
      await update(bob, id, 1, { flagged: true }),
      await finish(bob, id, "quit"),
    ];
    expect(responses.map(r => r.status)).toEqual([404, 404, 404, 404]);
    expect(await (await current(bob)).json()).toBeNull();
    expect(await (await get(ada, id)).json()).toMatchObject({ status: "open" });
  });

  it("rejects malformed ids and queries", async () => {
    expect((await get(ada, "not-a-uuid")).status).toBe(400);
    expect((await current(ada, "")).status).toBe(400);
    const { id } = await started(ada, practice);
    expect((await finish(ada, id, "win")).status).toBe(400);
  });
});
