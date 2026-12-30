import { expect, it } from "vitest";
import type { CardId } from "../flashcards";
import { type DeckRun, newRun, rateFirst, skipFirst, summarize } from "../deck-run";

const card = (id: string): CardId => ({ source: "flashcard", id });
const run: DeckRun<CardId> = { ...newRun(), queue: [card("a"), card("b")], remaining: 5 };
const ids = ({ queue }: DeckRun<CardId>) => queue.map(c => c.id);

it("moves on when a card leaves the first box", () => {
  const next = rateFirst(run, "good", 1);
  expect(ids(next)).toEqual(["b"]);
  expect(next).toMatchObject({ remaining: 4, done: 1, turns: 1 });
});

it("shows a card in the first box again after the others", () => {
  const next = rateFirst(run, "again", 0);
  expect(ids(next)).toEqual(["b", "a"]);
  expect(next).toMatchObject({ remaining: 5, done: 0, turns: 1 });
});

it("counts each card once, by its first rating", () => {
  const all = [
    ["again", 0],
    ["hard", 1],
    ["easy", 2],
  ] as const;
  const end = all.reduce((current, [rating, box]) => rateFirst(current, rating, box), run);
  expect(ids(end)).toEqual([]);
  expect(summarize(end)).toEqual({ known: 0, hard: 1, again: 1 });
});

it("tells apart a flashcard and a question with the same id", () => {
  const queue: CardId[] = [card("a"), { source: "question", id: "a" }];
  const end = rateFirst(rateFirst({ ...run, queue }, "good", 1), "easy", 2);
  expect(summarize(end)).toEqual({ known: 2, hard: 0, again: 0 });
});

it("skips a card that is gone without counting it", () => {
  const next = skipFirst(run);
  expect(ids(next)).toEqual(["b"]);
  expect(next).toMatchObject({ remaining: 4, done: 0 });
  expect(summarize(next)).toEqual({ known: 0, hard: 0, again: 0 });
});
