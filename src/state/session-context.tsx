"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { withShuffledOptions } from "@/lib/session";
import type { Question, Run, SessionMode, SessionOutcome, SessionResult } from "@/types";
import { useCertPath } from "./cert-context";
import { useProgress } from "./progress-context";

interface SessionValue {
  /** The session being answered, if any. */
  run: Run | null;
  /** The last finished session, shown on the results page. */
  result: SessionResult | null;
  /** Starts a session and navigates to it. Empty sets are ignored. */
  start: (set: Question[], mode: SessionMode, secs?: number) => void;
  /** Records the outcome and navigates to the results. */
  finish: (outcome: SessionOutcome) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

/* A session is transient: it lives in memory for the current visit and
   is not restored after a reload, exactly like a paper mock exam. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = useCertPath();
  const { recordSession } = useProgress();
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<SessionResult | null>(null);

  const start = useCallback<SessionValue["start"]>(
    (set, mode, secs = 0) => {
      if (!set.length) return;
      setRun({ set: set.map(withShuffledOptions), mode, secs });
      router.push(path("/session"));
    },
    [router, path],
  );

  const finish = useCallback<SessionValue["finish"]>(
    outcome => {
      const mode = run?.mode ?? "practice";
      recordSession(mode, outcome);
      setResult({ ...outcome, mode });
      router.replace(path("/results"));
    },
    [run, recordSession, router, path],
  );

  const value = useMemo(() => ({ run, result, start, finish }), [run, result, start, finish]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession must be used inside <SessionProvider>");
  return v;
}
