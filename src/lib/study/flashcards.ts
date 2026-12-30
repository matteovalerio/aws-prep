import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { shuffle } from "@/lib/utils";
import type { Rating } from "@/types";

/** Cards sent at a time: a whole deck would be an easy copy of the questions. */
export const CARDS_PER_REQUEST = 20;

const RATINGS = ["again", "hard", "good", "easy"] as const satisfies Rating[];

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

/** Cards to review from the one waiting longest, then new ones. Studying ahead adds the
    others, from the one seen longest ago, so that all come up before any repeats. */
export function chooseCards(deck: DeckCard[], ahead: boolean, now: Date): DeckCard[] {
  const rated = deck.filter(isRated);
  const due = rated.filter(card => isDue(card, now)).sort(byTime("dueAt"));
  const fresh = shuffle(deck.filter(card => !isRated(card)));
  const later = rated.filter(card => !isDue(card, now)).sort(byTime("reviewedAt"));
  return [...due, ...fresh, ...(ahead ? later : [])].slice(0, CARDS_PER_REQUEST);
}
