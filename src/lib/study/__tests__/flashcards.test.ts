import { describe, expect, it } from "vitest";
import {
  CARDS_PER_REQUEST,
  chooseCards,
  countDue,
  type DeckCard,
  daysUntilBack,
  nextDueAt,
  RATINGS,
} from "../flashcards";

const day = (n: number) => new Date(Date.UTC(2027, 0, n));
const NOW = day(10);

const fresh = (id: string): DeckCard => ({ source: "flashcard", id, review: null });
const rated = (id: string, dueAt: Date, reviewedAt = day(1)): DeckCard => ({
  ...fresh(id),
  review: { box: 1, reps: 1, lapses: 0, dueAt, reviewedAt },
});
const ids = (cards: DeckCard[]) => cards.map(c => c.id);

describe("the cards to study", () => {
  const deck = [
    fresh("new"),
    rated("tomorrow", day(11), day(9)),
    rated("next week", day(17), day(8)),
    rated("just now", NOW),
    rated("late", day(5)),
  ];

  it("start from the one waiting longest and end with the new ones", () => {
    expect(ids(chooseCards(deck, false, NOW))).toEqual(["late", "just now", "new"]);
    expect(countDue(deck, NOW)).toBe(3);
    expect(nextDueAt(deck, NOW)).toEqual(day(11));
  });

  it("go on with those seen longest ago when studying ahead", () => {
    expect(ids(chooseCards(deck, true, NOW)).slice(3)).toEqual(["next week", "tomorrow"]);
  });

  it("leave the ones still in the first box for last, so that new cards come up", () => {
    const inFirstBox = (id: string, reviewedAt: Date): DeckCard => {
      const card = rated(id, reviewedAt, reviewedAt);
      return { ...card, review: { ...card.review!, box: 0 } };
    };
    const hard = Array.from({ length: 25 }, (_, i) => inFirstBox(`hard ${i}`, day(9)));
    const cards = [...hard, inFirstBox("seen first", day(8)), fresh("new"), rated("late", day(5))];
    expect(ids(chooseCards(cards, false, NOW)).slice(0, 3)).toEqual(["late", "new", "seen first"]);
  });

  it("come a few at a time", () => {
    const many = Array.from({ length: 50 }, (_, i) => fresh(`c${i}`));
    expect(chooseCards(many, false, NOW)).toHaveLength(CARDS_PER_REQUEST);
    expect(countDue(many, NOW)).toBe(50);
  });
});

it("has no next date when every card is due", () => {
  expect(nextDueAt([fresh("new"), rated("late", day(5))], NOW)).toBeNull();
});

it("tells in how many days a card comes back for each rating", () => {
  const days = (box: number | null) =>
    RATINGS.map(rating => daysUntilBack(box === null ? null : { box }, rating));
  expect(days(null)).toEqual([0, 0, 1, 3]);
  expect(days(2)).toEqual([0, 3, 7, 21]);
  expect(days(4)).toEqual([0, 21, 21, 21]);
});
