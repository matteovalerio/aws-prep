import { and, eq } from "drizzle-orm";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postRating } from "@/app/api/flashcards/ratings/route";
import { GET as readCards } from "@/app/api/flashcards/route";
import { GET as readProgress } from "@/app/api/progress/route";
import { GET as readRules } from "@/app/api/rules/route";
import { srsNext } from "@/lib/srs";
import type { CardId, CardReview, CardsToStudy } from "@/lib/study/flashcards";
import type { Rule } from "@/lib/study/rules";
import type { Rating, SrsState } from "@/types";
import { createTestAuth, ORIGIN, signIn } from "../../auth/__tests__/sign-in";
import { flashcard, flashcardReview, questionVersion, user } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import {
  answer,
  certificationId,
  exam,
  finish,
  practice,
  RIGHT,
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
  await db.insert(flashcard).values(
    ["c0", "c1"].map((id, position) => ({
      certificationId,
      id,
      position,
      category: "Ports",
      front: `Front of ${id}`,
      back: `Back of ${id}`,
    })),
  );
});

beforeEach(async () => {
  setClock(START);
  await db.delete(user);
  ada = await signIn(app, "ada@example.com");
});

afterEach(() => {
  vi.useRealTimers();
});

const request = (path: string, headers: Headers, query: Record<string, string>) =>
  new Request(`${ORIGIN}/api/${path}?${new URLSearchParams({ certificationId, ...query })}`, {
    headers,
  });

const getCards = (headers: Headers, query = {}) => readCards(request("flashcards", headers, query));
const cardsOf = async (headers: Headers, query = {}): Promise<CardsToStudy> =>
  (await getCards(headers, query)).json();
const getRules = (headers: Headers, query = {}) => readRules(request("rules", headers, query));

const c0: CardId = { source: "flashcard", id: "c0" };
const rate = (headers: Headers, card: object, rating: string) =>
  postRating(send("POST", headers, { certificationId, card, rating }));
const rated = async (headers: Headers, card: CardId, rating: Rating): Promise<CardReview> => {
  const response = await rate(headers, card, rating);
  expect(response.status).toBe(200);
  return response.json();
};

/** Answers every question of the certification, the first ones right. */
async function answerAll(headers: Headers, right: number): Promise<string> {
  const { id } = await started(headers, { ...practice, length: 20 });
  for (let position = 1; position <= 20; position += 1) {
    await answer(headers, id, position, position <= right ? RIGHT : WRONG);
  }
  return id;
}

describe("the deck", () => {
  it("starts with the cards of the certification, all to review", async () => {
    const { due, total, nextDueAt, cards } = await cardsOf(ada);
    expect([due, total, nextDueAt]).toEqual([2, 2, null]);
    expect(cards.toSorted((a, b) => a.id.localeCompare(b.id))[0]).toEqual({
      ...c0,
      category: "Ports",
      front: "Front of c0",
      back: "Back of c0",
      review: null,
    });
  });

  it("gets a card for each question missed, once the session is over", async () => {
    const session = await answerAll(ada, 1);
    expect((await cardsOf(ada)).total).toBe(2);
    await finish(ada, session, "submit");

    const { total, cards } = await cardsOf(ada);
    expect([total, cards.length]).toEqual([21, 20]);
    const card = cards.find(c => c.source === "question")!;
    expect(card).toEqual({
      source: "question",
      id: card.id,
      domain: expect.stringMatching(/^(net|sec)$/),
      prompt: `Prompt of ${card.id}`,
      solution: [RIGHT],
      takeaway: "SECRET takeaway",
      explanation: "SECRET explanation",
      review: null,
    });
  });

  it("hides the cards of the questions being asked", async () => {
    await finish(ada, await answerAll(ada, 0), "submit");
    const { id } = await started(ada, { ...practice, length: 20 });
    expect((await cardsOf(ada)).total).toBe(2);
    expect((await rate(ada, { source: "question", id: "q3" }, "good")).status).toBe(404);
    await finish(ada, id, "quit");
    expect((await cardsOf(ada)).total).toBe(22);
  });

  it("gets the questions of a mock exam that ran out of time", async () => {
    await started(ada, exam);
    setClock("2027-01-10T10:21:00Z");
    expect((await cardsOf(ada)).total).toBe(12);
  });

  it("loses the card of a question withdrawn from learners", async () => {
    await finish(ada, await answerAll(ada, 1), "submit");
    const missed = (await cardsOf(ada)).cards.find(c => c.source === "question")!;
    const { source, id } = missed;
    const setStatus = (status: "retired" | "published") =>
      db
        .update(questionVersion)
        .set({ status })
        .where(
          and(
            eq(questionVersion.certificationId, certificationId),
            eq(questionVersion.questionId, id),
          ),
        );
    await setStatus("retired");
    try {
      expect((await cardsOf(ada)).total).toBe(20);
      expect((await rate(ada, { source, id }, "good")).status).toBe(404);
    } finally {
      await setStatus("published");
    }
  });
});

describe("rating a card", () => {
  it("gives the same dates as the current app", async () => {
    let old: SrsState | undefined;
    const ratings: Rating[] = ["hard", "good", "good", "again", "easy", "easy", "easy", "hard"];
    for (const [i, rating] of ratings.entries()) {
      setClock(`2027-01-${10 + i}T10:00:00Z`);
      ada = await signIn(app, "ada@example.com");
      old = srsNext(old, rating);
      expect(await rated(ada, c0, rating)).toEqual({
        box: old.box,
        reps: old.reps,
        lapses: old.lapses,
        dueAt: new Date(old.due).toISOString(),
        reviewedAt: new Date().toISOString(),
      });
    }
  });

  it("moves the card on every device", async () => {
    const phone = await signIn(app, "ada@example.com");
    const { dueAt } = await rated(ada, c0, "good");
    expect(dueAt).toBe("2027-01-11T10:00:00.000Z");
    const { due, nextDueAt, cards } = await cardsOf(phone);
    expect([due, nextDueAt, cards.map(c => c.id)]).toEqual([1, dueAt, ["c1"]]);

    setClock("2027-01-11T10:00:00Z");
    expect((await cardsOf(phone)).cards.map(c => c.id)).toEqual(["c0", "c1"]);
  });

  it("keeps a card rated again in the queue", async () => {
    await rated(ada, c0, "again");
    expect(await cardsOf(ada)).toMatchObject({ due: 2, nextDueAt: null });
  });

  it("can be done ahead of time", async () => {
    await rated(ada, c0, "easy");
    await rated(ada, { ...c0, id: "c1" }, "good");
    expect((await cardsOf(ada)).cards).toEqual([]);
    expect((await cardsOf(ada, { ahead: "false" })).cards).toEqual([]);
    expect((await cardsOf(ada, { ahead: "true" })).cards).toHaveLength(2);
    expect((await rated(ada, c0, "good")).box).toBe(3);
  });

  it("counts both ratings when two devices send them together", async () => {
    await Promise.all([rated(ada, c0, "good"), rated(ada, c0, "good")]);
    const reviews = await db.select().from(flashcardReview);
    expect(reviews.map(r => [r.flashcardId, r.box, r.reps])).toEqual([["c0", 2, 2]]);
  });

  it("counts once when the answer is lost and the rating sent again", async () => {
    const rateFirstTime = () =>
      postRating(send("POST", ada, { certificationId, card: c0, rating: "good", reps: 0 }));
    const first = await (await rateFirstTime()).json();
    expect(await (await rateFirstTime()).json()).toEqual(first);
    expect(first).toMatchObject({ box: 1, reps: 1 });
  });

  it("works on the card of a missed question, and only once it is in the deck", async () => {
    const card = { source: "question", id: "q3" } as const;
    expect((await rate(ada, card, "good")).status).toBe(404);
    await finish(ada, await answerAll(ada, 0), "submit");
    expect((await rated(ada, card, "good")).box).toBe(1);
    expect(await cardsOf(ada)).toMatchObject({ due: 21, total: 22 });
  });

  it("rejects unknown cards, ratings and certifications", async () => {
    expect((await rate(ada, { ...c0, id: "missing" }, "good")).status).toBe(404);
    expect((await rate(ada, { ...c0, id: "\u0000" }, "good")).status).toBe(404);
    expect((await rate(ada, { ...c0, source: "other" }, "good")).status).toBe(400);
    expect((await rate(ada, c0, "perfect")).status).toBe(400);
    expect((await getCards(ada, { certificationId: "missing" })).status).toBe(400);
    expect((await getCards(ada, { ahead: "maybe" })).status).toBe(400);
  });
});

it("counts the cards to review in the progress", async () => {
  await rated(ada, c0, "good");
  const progress = await readProgress(request("progress", ada, { timeZone: "UTC" }));
  expect(await progress.json()).toMatchObject({ dueCards: 1, plan: null });
});

describe("the rules to remember", () => {
  it("come from the published questions, without their text", async () => {
    await finish(ada, await answerAll(ada, 20), "submit");
    const response = await getRules(ada, { search: "prompt of q1", domain: "sec" });
    const rules: Rule[] = await response.json();
    expect(rules).toEqual([{ takeaway: "SECRET takeaway", domain: "sec", task: "2.1" }]);
    expect(await (await getRules(ada, { search: "nothing like this" })).json()).toEqual([]);
  });

  it("cannot be found by the text of a question still to answer", async () => {
    const byPrompt = async () =>
      (await (await getRules(ada, { search: "prompt of q" })).json()) as Rule[];
    expect(await byPrompt()).toEqual([]);

    await finish(ada, await answerAll(ada, 20), "submit");
    expect(await byPrompt()).toHaveLength(1);

    const again = await started(ada, { ...practice, length: 20 });
    expect(await byPrompt()).toEqual([]);
    await finish(ada, again.id, "quit");
    expect(await byPrompt()).toHaveLength(1);
  });

  it("reject an unknown certification or a long search", async () => {
    expect((await getRules(ada, { certificationId: "missing" })).status).toBe(400);
    expect((await getRules(ada, { search: "a".repeat(101) })).status).toBe(400);
  });
});

describe("access", () => {
  it("answers 401 without a session", async () => {
    const nobody = new Headers();
    const responses = [
      await getCards(nobody),
      await rate(nobody, c0, "good"),
      await getRules(nobody),
    ];
    expect(responses.map(r => r.status)).toEqual([401, 401, 401]);
  });

  it("keeps the ratings of each user apart", async () => {
    await rated(ada, c0, "good");
    const bob = await signIn(app, "bob@example.com");
    expect(await cardsOf(bob)).toMatchObject({ due: 2, nextDueAt: null });
    expect((await rated(bob, c0, "good")).reps).toBe(1);
  });
});
