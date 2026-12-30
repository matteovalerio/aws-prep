import type { Rating } from "@/types";
import type { CardId, CardReview } from "./flashcards";

export interface RunCard extends CardId {
  review: Pick<CardReview, "box" | "reps"> | null;
}

/** A learner going through the cards, one at a time. */
export interface DeckRun<Card extends RunCard> {
  /** The first one is on screen. */
  queue: Card[];
  /** Cards still to learn, also those not in the queue yet. */
  remaining: number;
  /** Cards that will come back another day. */
  done: number;
  /** Ratings given: a card may get several. */
  turns: number;
  /** The first rating of each card, by card. */
  firstRatings: Map<string, Rating>;
}

export const newRun = <Card extends RunCard>(): DeckRun<Card> => ({
  queue: [],
  remaining: 0,
  done: 0,
  turns: 0,
  firstRatings: new Map(),
});

const keyOf = ({ source, id }: CardId) => `${source}/${id}`;

/** `review` is the one after the rating: from the first box the card comes back in this run. */
export function rateFirst<Card extends RunCard>(
  run: DeckRun<Card>,
  rating: Rating,
  review: NonNullable<RunCard["review"]>,
): DeckRun<Card> {
  const [card, ...others] = run.queue;
  const comesBack = review.box === 0;
  const firstRatings = new Map(run.firstRatings);
  if (!firstRatings.has(keyOf(card))) firstRatings.set(keyOf(card), rating);
  return {
    queue: comesBack ? [...others, { ...card, review }] : others,
    remaining: run.remaining - (comesBack ? 0 : 1),
    done: run.done + (comesBack ? 0 : 1),
    turns: run.turns + 1,
    firstRatings,
  };
}

/** For a card that has left the deck in the meantime. */
export const skipFirst = <Card extends RunCard>(run: DeckRun<Card>): DeckRun<Card> => ({
  ...run,
  queue: run.queue.slice(1),
  remaining: run.remaining - 1,
  turns: run.turns + 1,
});

/** How well the learner knew the cards when they first came up. */
export function summarize({ firstRatings }: DeckRun<RunCard>) {
  const ratings = [...firstRatings.values()];
  const count = (...wanted: Rating[]) => ratings.filter(r => wanted.includes(r)).length;
  return { known: count("good", "easy"), hard: count("hard"), again: count("again") };
}
