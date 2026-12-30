import { useEffect } from "react";
import { RATINGS } from "@/lib/study/flashcards";
import type { Rating } from "@/types";

/** The controls that the space bar already activates. */
const OWN_SPACE = "button, a";

/** Space flips the card, 1-4 rate it. */
export function useCardKeys(onFlip: () => void, onRate: (rating: Rating) => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const { key, target } = event;
      const rating = RATINGS[Number(key) - 1];
      if (rating) onRate(rating);
      if (key !== " " || (target instanceof Element && target.closest(OWN_SPACE))) return;
      // Or the page would scroll.
      event.preventDefault();
      onFlip();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}
