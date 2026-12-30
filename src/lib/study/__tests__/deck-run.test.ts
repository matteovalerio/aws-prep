import { expect, it } from "vitest";
import { type DeckRun, type RunCard, newRun, rateFirst, skipFirst, summarize } from "../deck-run";

const card = (id: string): RunCard => ({ source: "flashcard", id, review: null });
const inBox = (box: number) => ({ box, reps: 1 });
const run: DeckRun<RunCard> = { ...newRun(), queue: [card("a"), card("b")], remaining: 5 };
const ids = ({ queue }: DeckRun<RunCard>) => queue.map(c => c.id);

it("moves on when a card leaves the first box", () => {
  const next = rateFirst(run, "good", inBox(1));
  expect(ids(next)).toEqual(["b"]);
  expect(next).toMatchObject({ remaining: 4, done: 1, turns: 1 });
});

it("shows a card in the first box again after the others", () => {
  const next = rateFirst(run, "again", inBox(0));
  expect(ids(next)).toEqual(["b", "a"]);
  expect(next.queue[1].review).toEqual(inBox(0));
  expect(next).toMatchObject({ remaining: 5, done: 0, turns: 1 });
});

it("counts each card once, by its first rating", () => {
  const all = [
    ["again", 0],
    ["hard", 1],
    ["easy", 2],
  ] as const;
  const end = all.reduce((current, [rating, box]) => rateFirst(current, rating, inBox(box)), run);
  expect(ids(end)).toEqual([]);
  expect(summarize(end)).toEqual({ known: 0, hard: 1, again: 1 });
});

it("tells apart a flashcard and a question with the same id", () => {
  const queue: RunCard[] = [card("a"), { source: "question", id: "a", review: null }];
  const end = rateFirst(rateFirst({ ...run, queue }, "good", inBox(1)), "easy", inBox(2));
  expect(summarize(end)).toEqual({ known: 2, hard: 0, again: 0 });
});

it("skips a card that is gone without counting it", () => {
  const next = skipFirst(run);
  expect(ids(next)).toEqual(["b"]);
  expect(next).toMatchObject({ remaining: 4, done: 0 });
  expect(summarize(next)).toEqual({ known: 0, hard: 0, again: 0 });
});
