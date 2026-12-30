import type { DeckCard, Rating, SrsState } from "@/types";
import { DAY_MS } from "./utils";

/* spaced repetition: five Leitner boxes, persisted across sessions */
export const BOX_DAYS = [0, 1, 3, 7, 21];

export const RATINGS: { r: Rating; label: string; hint: string }[] = [
  { r: "again", label: "Again", hint: "reset" },
  { r: "hard", label: "Hard", hint: "same box" },
  { r: "good", label: "Good", hint: "next box" },
  { r: "easy", label: "Easy", hint: "skip a box" },
];

export const srsNext = (cur: SrsState | undefined, rating: Rating, now = Date.now()): SrsState => {
  const box = cur ? cur.box : 0;
  const last = BOX_DAYS.length - 1;
  const nb =
    rating === "again"
      ? 0
      : rating === "hard"
        ? box
        : rating === "easy"
          ? Math.min(last, box + 2)
          : Math.min(last, box + 1);
  return {
    box: nb,
    due: now + (rating === "again" ? 0 : BOX_DAYS[nb] * DAY_MS),
    reps: (cur?.reps || 0) + 1,
    lapses: (cur?.lapses || 0) + (rating === "again" ? 1 : 0),
  };
};

export const dueCount = (
  deck: DeckCard[],
  srs: Record<string, SrsState>,
  now = Date.now(),
): number => deck.filter(c => !srs[c.key] || srs[c.key].due <= now).length;
