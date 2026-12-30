import { useCallback, useEffect, useState } from "react";
import { type DeckRun, newRun, rateFirst, skipFirst } from "@/lib/study/deck-run";
import type { Rating } from "@/types";
import {
  type BrowserCard,
  type BrowserCards,
  isGone,
  isSignedOut,
  rateCard,
  readCards,
} from "../../../../../study-api";

type Problem = "load" | "save" | "signedOut";

/** The cards arrive a few at a time. When they run out it asks for more: none means done. */
export function useDeck(certificationId: string) {
  const [run, setRun] = useState<DeckRun<BrowserCard>>(newRun);
  /** The last answer of the server; null while waiting for the next one. */
  const [loaded, setLoaded] = useState<BrowserCards | null>(null);
  const [ahead, setAhead] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const load = useCallback(
    (withFuture: boolean) =>
      readCards(certificationId, withFuture).then(
        found => {
          setLoaded(found);
          setRun(current => ({
            ...current,
            queue: found.cards,
            remaining: withFuture ? found.cards.length : found.due,
          }));
        },
        error => setProblem(isSignedOut(error) ? "signedOut" : "load"),
      ),
    [certificationId],
  );
  useEffect(() => {
    load(false);
  }, [load]);

  const goOn = (next: DeckRun<BrowserCard>) => {
    setRun(next);
    if (next.queue.length > 0) return;
    setLoaded(null);
    setAhead(false);
    load(false);
  };

  const rate = async (rating: Rating) => {
    const [{ source, id }] = run.queue;
    setSaving(true);
    setProblem(null);
    try {
      const { box } = await rateCard({ certificationId, card: { source, id }, rating });
      goOn(rateFirst(run, rating, box));
    } catch (error) {
      if (isGone(error)) goOn(skipFirst(run));
      else setProblem(isSignedOut(error) ? "signedOut" : "save");
    } finally {
      setSaving(false);
    }
  };

  const studyAhead = () => {
    setRun(newRun());
    setLoaded(null);
    setAhead(true);
    load(true);
  };

  const reload = () => {
    setProblem(null);
    load(ahead);
  };

  return { run, loaded, saving, problem, rate, studyAhead, reload };
}
