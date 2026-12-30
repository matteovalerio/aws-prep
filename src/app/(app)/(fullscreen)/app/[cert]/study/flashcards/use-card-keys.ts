import { useEffect } from "react";
import { RATINGS } from "@/lib/study/flashcards";
import type { Rating } from "@/types";

/** Space flips the card, 1-4 rate it. */
export function useCardKeys(onFlip: () => void, onRate: (rating: Rating) => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const { key, target } = event;
      const rating = RATINGS[Number(key) - 1];
      if (rating) onRate(rating);
      // On a button the space bar presses it.
      if (key !== " " || (target instanceof Element && target.closest("button"))) return;
      // Or the page would scroll.
      event.preventDefault();
      onFlip();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}
