"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { computePlan, type Plan } from "@/lib/plan";
import {
  EMPTY_PROGRESS,
  buildDeck,
  domainStats,
  masteryQueue,
  recordSession,
  totals,
  type DomainStats,
  type Totals,
} from "@/lib/progress";
import { dueCount, srsNext } from "@/lib/srs";
import { progressStore } from "@/lib/storage";
import { mergeProgress } from "@/lib/transfer";
import type { DeckCard, Progress, Rating, SessionMode, SessionOutcome } from "@/types";
import { useBank } from "./cert-context";
import { useRemoteSync, type RemoteSync } from "./use-remote-sync";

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
  /** Deletes all progress, on every synced device. */
  reset: () => void;
  /** Automatic sync with the server, when this device has a sync key. */
  sync: RemoteSync;
}

const ProgressContext = createContext<ProgressValue | null>(null);

const serverSnapshot = () => EMPTY_PROGRESS;

/* a new generation replaces older ones on every synced device */
const nextGen = (...ps: Progress[]): number => Math.max(0, ...ps.map(p => p.gen || 0)) + 1;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const bank = useBank();
  const store = progressStore(bank.cert.id);
  const progress = useSyncExternalStore(store.subscribe, store.get, serverSnapshot);
  const loaded = useHydrated();
  const [now, setNow] = useState(() => Date.now());
  const sync = useRemoteSync(bank.cert.id, store, progress);

  /* every write goes through here, so derived "due" values stay current */
  const commit = useCallback(
    (update: (p: Progress, at: number) => Progress) => {
      const at = Date.now();
      store.set(update(store.get(), at));
      setNow(at);
    },
    [store],
  );

  const { hist, srs, logs, exam } = progress;
  const deck = useMemo(() => buildDeck(bank, hist), [bank, hist]);
  const stats = useMemo(() => domainStats(bank, hist), [bank, hist]);
  const sums = useMemo(() => totals(bank, stats, hist), [bank, stats, hist]);
  const wrongIds = useMemo(() => masteryQueue(hist), [hist]);
  const due = useMemo(() => dueCount(deck, srs, now), [deck, srs, now]);
  const plan = useMemo(
    () => computePlan(bank, exam, hist, logs, due, now),
    [bank, exam, hist, logs, due, now],
  );

  const value = useMemo<ProgressValue>(
    () => ({
      progress,
      loaded,
      now,
      deck,
      stats,
      totals: sums,
      wrongIds,
      due,
      plan,
      setExamDate: date =>
        commit((p, at) => ({
          ...p,
          exam: { date, setOn: p.exam?.setOn && p.exam.date === date ? p.exam.setOn : at },
        })),
      /* date 0 rather than null, so that clearing wins over the old date when devices merge */
      clearExamDate: () => commit((p, at) => ({ ...p, exam: { date: 0, setOn: at } })),
      rateCard: (key, rating) =>
        commit((p, at) => ({ ...p, srs: { ...p.srs, [key]: srsNext(p.srs[key], rating, at) } })),
      recordSession: (mode, outcome) =>
        commit((p, at) => recordSession(p, mode, outcome, at, bank.cert.tasks)),
      /* importing a code adds to what is here, whatever generation the code came from */
      applyProgress: (incoming, mode) =>
        commit(p =>
          mode === "merge"
            ? mergeProgress(p, { ...incoming, gen: p.gen })
            : { ...incoming, gen: nextGen(p, incoming) },
        ),
      reset: () => commit(p => ({ ...EMPTY_PROGRESS, gen: nextGen(p) })),
      sync,
    }),
    [bank.cert.tasks, progress, loaded, now, deck, stats, sums, wrongIds, due, plan, commit, sync],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressValue {
  const v = useContext(ProgressContext);
  if (!v) throw new Error("useProgress must be used inside <ProgressProvider>");
  return v;
}
