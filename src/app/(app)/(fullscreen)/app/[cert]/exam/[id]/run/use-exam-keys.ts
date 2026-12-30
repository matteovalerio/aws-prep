import { useEffect } from "react";

/** The controls that Enter already activates. */
const OWN_ENTER = "button, a, summary";

/** The keys that move between questions. Those that answer are in the answer field. */
export function useExamKeys({
  enabled,
  onNext,
  onPrevious,
  onEnter,
  onFlag,
}: {
  enabled: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onEnter: () => void;
  onFlag: () => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const action = findAction(event);
      if (!action) return;
      // Or the arrows would also choose another option.
      event.preventDefault();
      action();
    };
    const findAction = ({ key, target }: KeyboardEvent) => {
      if (key === "ArrowRight") return onNext;
      if (key === "ArrowLeft") return onPrevious;
      if (key.toLowerCase() === "f") return onFlag;
      const hasOwnEnter = target instanceof Element && target.closest(OWN_ENTER);
      return key === "Enter" && !hasOwnEnter ? onEnter : undefined;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}
