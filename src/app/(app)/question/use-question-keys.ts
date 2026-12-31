import { useEffect } from "react";
import { isBehindDialog } from "@/ui/Dialog";

/** The controls that Enter already activates. */
const OWN_ENTER = "button, a, summary";

/** The keys around a question. Those that answer are in the answer field. Without `onNext`
    and `onPrevious` the arrows only move between the options. */
export function useQuestionKeys({
  enabled = true,
  onNext,
  onPrevious,
  onEnter,
  onFlag,
}: {
  enabled?: boolean;
  onNext?: () => void;
  onPrevious?: () => void;
  onEnter: () => void;
  onFlag: () => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isBehindDialog()) return;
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
