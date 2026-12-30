import { useCallback, useEffect, useState } from "react";
import type { StudyProgress } from "@/lib/study/progress";
import type { SessionSummary } from "@/lib/study/results";
import { isSignedOut, readProgress, readSessions } from "../../../study-api";

/** Reads from the browser, which knows the time zone that decides what day it is. */
export function useProgress(certificationId: string) {
  const [data, setData] = useState<{
    progress: StudyProgress;
    sessions: SessionSummary[];
  } | null>(null);
  const [problem, setProblem] = useState<"failed" | "signedOut" | null>(null);

  const load = useCallback(() => {
    Promise.all([readProgress(certificationId), readSessions(certificationId)]).then(
      ([progress, sessions]) => setData({ progress, sessions }),
      error => setProblem(isSignedOut(error) ? "signedOut" : "failed"),
    );
  }, [certificationId]);
  useEffect(load, [load]);

  const retry = () => {
    setProblem(null);
    load();
  };
  return { data, problem, retry };
}
