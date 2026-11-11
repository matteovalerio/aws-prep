"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { computePlan, type Plan } from "@/lib/plan";
import {
  EMPTY_PROGRESS, buildDeck, domainStats, masteryQueue, recordSession, totals,
  type DomainStats, type Totals,
} from "@/lib/progress";
import { dueCount, srsNext } from "@/lib/srs";
import { progressStore } from "@/lib/storage";
import { mergeProgress } from "@/lib/transfer";
import type { DeckCard, Progress, Rating, SessionMode, SessionOutcome } from "@/types";
import { useBank } from "./cert-context";

interface ProgressValue {
  progress: Progress;
  /** False until the saved progress has been read from the browser. */
  loaded: boolean;
  /** Reference time for everything derived below. */
  now: number;
  deck: DeckCard[];
  stats: DomainStats;
  totals: Totals;
  /** Ids in the mastery queue. */
  wrongIds: string[];
  /** Flashcards due now. */
  due: number;
  plan: Plan | null;
  setExamDate: (date: number) => void;
  clearExamDate: () => void;
  rateCard: (key: string, rating: Rating) => void;
  recordSession: (mode: SessionMode, outcome: SessionOutcome) => void;
  applyProgress: (incoming: Progress, mode: "merge" | "replace") => void;
  reset: () => void;
}

const ProgressContext = createContext<ProgressValue | null>(null);

const serverSnapshot = () => EMPTY_PROGRESS;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const bank = useBank();
  const store = progressStore(bank.cert.id);
  const progress = useSyncExternalStore(store.subscribe, store.get, serverSnapshot);
  const loaded = useHydrated();
  const [now, setNow] = useState(() => Date.now());

  /* every write goes through here, so derived "due" values stay current */
  const commit = useCallback((update: (p: Progress, at: number) => Progress) => {
    const at = Date.now();
    store.set(update(store.get(), at));
    setNow(at);
  }, [store]);

  const { hist, srs, logs, exam } = progress;
  const deck = useMemo(() => buildDeck(bank, hist), [bank, hist]);
  const stats = useMemo(() => domainStats(bank, hist), [bank, hist]);
  const sums = useMemo(() => totals(bank, stats, hist), [bank, stats, hist]);
  const wrongIds = useMemo(() => masteryQueue(hist), [hist]);
  const due = useMemo(() => dueCount(deck, srs, now), [deck, srs, now]);
  const plan = useMemo(() => computePlan(bank, exam, hist, logs, due, now), [bank, exam, hist, logs, due, now]);

  const value = useMemo<ProgressValue>(() => ({
    progress, loaded, now, deck, stats, totals: sums, wrongIds, due, plan,
    setExamDate: (date) => commit((p, at) => ({
      ...p, exam: { date, setOn: p.exam?.setOn && p.exam.date === date ? p.exam.setOn : at },
    })),
    clearExamDate: () => commit((p) => ({ ...p, exam: null })),
    rateCard: (key, rating) => commit((p, at) => ({ ...p, srs: { ...p.srs, [key]: srsNext(p.srs[key], rating, at) } })),
    recordSession: (mode, outcome) => commit((p, at) => recordSession(p, mode, outcome, at)),
    applyProgress: (incoming, mode) => commit((p) => (mode === "merge" ? mergeProgress(p, incoming) : incoming)),
    reset: () => { store.clear(); setNow(Date.now()); },
  }), [progress, loaded, now, deck, stats, sums, wrongIds, due, plan, commit, store]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressValue {
  const v = useContext(ProgressContext);
  if (!v) throw new Error("useProgress must be used inside <ProgressProvider>");
  return v;
}
