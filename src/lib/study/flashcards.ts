import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { BOX_DAYS, srsNext } from "@/lib/srs";
import { shuffle } from "@/lib/utils";
import type { Rating } from "@/types";

/** Cards sent at a time: a whole deck would be an easy copy of the questions. */
export const CARDS_PER_REQUEST = 20;

/** From the worst to the best. */
export const RATINGS = ["again", "hard", "good", "easy"] as const satisfies Rating[];

/** Ids are unique only within a source. */
const cardId = z.strictObject({
  /** `question` is a card made from a question the learner got wrong. */
  source: z.enum(["flashcard", "question"]),
  id: z.string().min(1).max(100),
});

export type CardId = z.infer<typeof cardId>;

export const isSameCard = (a: CardId, b: CardId): boolean => a.source === b.source && a.id === b.id;

export const cardRating = z.strictObject({
  certificationId,
  card: cardId,
  rating: z.enum(RATINGS),
  /** Of the card as shown. If it was rated since then, this rating is a repeat and does not count. */
  reps: z.int().nonnegative().optional(),
});

export type CardRating = z.infer<typeof cardRating>;

export interface CardReview {
  /** Index of `BOX_DAYS`. */
  box: number;
  dueAt: Date;
  reps: number;
  /** Times rated "again". */
  lapses: number;
  reviewedAt: Date;
}

export interface DeckCard extends CardId {
  /** Null until the first rating. */
  review: CardReview | null;
}

export type CardContent =
  | { source: "flashcard"; id: string; category: string; front: string; back: string }
  | {
      source: "question";
      id: string;
      domain: string;
      prompt: string;
      /** The right options, or whatever answers that type of question. */
      solution: string[];
      takeaway: string;
      explanation: string;
    };

export type StudyCard = CardContent & Pick<DeckCard, "review">;

export interface CardsToStudy {
  /** All the cards to review now, new ones included. */
  due: number;
  /** All the cards of the deck. */
  total: number;
  /** Of the first card not due yet. */
  nextDueAt: Date | null;
  /** The first ones to study. */
  cards: StudyCard[];
}

/** Days until the card comes back if it is rated so: 0 means at once. */
export function daysUntilBack(review: Pick<CardReview, "box"> | null, rating: Rating): number {
  const current = { box: review?.box ?? 0, due: 0, reps: 0, lapses: 0 };
  return BOX_DAYS[srsNext(current, rating).box];
}

type RatedCard = DeckCard & { review: CardReview };

const isRated = (card: DeckCard): card is RatedCard => card.review !== null;

/** A new card is due at once. */
const isDue = ({ review }: DeckCard, now: Date): boolean => review === null || review.dueAt <= now;

export const countDue = (deck: DeckCard[], now: Date): number =>
  deck.filter(card => isDue(card, now)).length;

const byTime = (time: "dueAt" | "reviewedAt") => (a: RatedCard, b: RatedCard) =>
  a.review[time].getTime() - b.review[time].getTime();

export function nextDueAt(deck: DeckCard[], now: Date): Date | null {
  const later = deck.filter(isRated).filter(card => !isDue(card, now));
  return later.sort(byTime("dueAt"))[0]?.review.dueAt ?? null;
}

/** Cards to review from the one waiting longest, then new ones, then those still in the
    first box. These are due again as soon as they are rated: placed earlier, a few of
    them would keep the new ones out. Studying ahead adds the cards not due yet. */
export function chooseCards(deck: DeckCard[], ahead: boolean, now: Date): DeckCard[] {
  const rated = deck.filter(isRated);
  const waiting = rated.filter(card => card.review.box > 0 && isDue(card, now));
  const fresh = shuffle(deck.filter(card => !isRated(card)));
  const repeatable = rated.filter(card => card.review.box === 0 || (ahead && !isDue(card, now)));
  return [
    ...waiting.sort(byTime("dueAt")),
    ...fresh,
    ...repeatable.sort(byTime("reviewedAt")),
  ].slice(0, CARDS_PER_REQUEST);
}
