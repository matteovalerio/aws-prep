import {
  GET as readQuestion,
  PATCH,
} from "@/app/api/study-sessions/[id]/questions/[position]/route";
import { POST as end } from "@/app/api/study-sessions/[id]/end/route";
import { GET as readResult } from "@/app/api/study-sessions/[id]/result/route";
import { GET as readSession } from "@/app/api/study-sessions/[id]/route";
import { GET as readCurrent } from "@/app/api/study-sessions/current/route";
import { POST as create, GET as list } from "@/app/api/study-sessions/route";
import type { SessionQuestion, SessionState } from "@/lib/study/session";
import { expect } from "vitest";
import { ORIGIN } from "../../auth/__tests__/sign-in";
import { certification, domain, question, questionVersion, task } from "../../db/schema";
import type { Database } from "../../db/types";

export const certificationId = "demo-01";
export const WRONG = "wrong";
export const RIGHT = "right";

/** 12 network and 8 security questions, for an exam weighted 60/40. The right option is
    always "a", as in the questions written so far. */
export async function saveDemoCertification(db: Database) {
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
  await db.insert(task).values([
    { certificationId, code: "1.1", domainKey: "net", position: 0, label: "" },
    { certificationId, code: "2.1", domainKey: "sec", position: 1, label: "" },
  ]);
  const ids = Array.from({ length: 20 }, (_, i) => `q${i}`);
  await db
    .insert(question)
    .values(
      ids.map((id, i) => ({
        certificationId,
        id,
        domainKey: i < 12 ? "net" : "sec",
        taskCode: i < 12 ? "1.1" : "2.1",
        level: 1,
      })),
    );
  await db.insert(questionVersion).values(ids.map(id => version(id)));
}

export const version = (questionId: string) => ({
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

export const url = `${ORIGIN}/api/study-sessions`;
export const context = (params: object) => ({ params: Promise.resolve(params) });

export const send = (method: string, headers: Headers, body: unknown) =>
  new Request(url, { method, headers, body: JSON.stringify(body) });

export const start = (headers: Headers, body: object) =>
  create(send("POST", headers, { certificationId, ...body }));

export const practice = { kind: "practice", length: 3 };
export const exam = { kind: "exam", length: 10 };

export async function started(headers: Headers, body: object): Promise<SessionState> {
  const response = await start(headers, body);
  expect(response.status).toBe(200);
  return response.json();
}

export const get = (headers: Headers, id: string) =>
  readSession(new Request(url, { headers }), context({ id }));

export const current = (headers: Headers, query = `?certificationId=${certificationId}`) =>
  readCurrent(new Request(`${url}/current${query}`, { headers }));

export const getQuestion = (headers: Headers, id: string, position: number | string) =>
  readQuestion(new Request(url, { headers }), context({ id, position: String(position) }));

export const update = (headers: Headers, id: string, position: number, body: unknown) =>
  PATCH(send("PATCH", headers, body), context({ id, position: String(position) }));

export const finish = (headers: Headers, id: string, action: string) =>
  end(send("POST", headers, { action }), context({ id }));

/** Answers as a learner would, looking for the option with that text. */
export async function answer(headers: Headers, id: string, position: number, text: string) {
  const shown: SessionQuestion = await (await getQuestion(headers, id, position)).json();
  const { options } = shown.content as { options: { id: string; text: string }[] };
  return update(headers, id, position, { answer: [options.find(o => o.text === text)!.id] });
}

export const getResult = (headers: Headers, id: string) =>
  readResult(new Request(url, { headers }), context({ id }));

export const listSessions = (headers: Headers, query = `?certificationId=${certificationId}`) =>
  list(new Request(`${url}${query}`, { headers }));
