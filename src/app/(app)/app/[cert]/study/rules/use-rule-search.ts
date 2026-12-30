import { useEffect, useState } from "react";
import type { Rule } from "@/lib/study/rules";
import { isSignedOut, readRules } from "../../../../study-api";

const TYPING_PAUSE_MS = 300;

/** Searches on the server, which also looks in the questions the learner already knows. */
export function useRuleSearch(certificationId: string, allRules: Rule[]) {
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState(allRules);
  const [problem, setProblem] = useState<"failed" | "signedOut" | null>(null);
  const term = search.trim();
  const isFiltered = term !== "" || domain !== null;

  // `attempt` repeats a search that failed.
  useEffect(() => {
    if (!isFiltered) return;
    let outdated = false;
    const show = (rules: Rule[]) => {
      if (outdated) return;
      setFound(rules);
      setProblem(null);
    };
    const fail = (error: unknown) => {
      if (!outdated) setProblem(isSignedOut(error) ? "signedOut" : "failed");
    };
    const timer = setTimeout(
      () => readRules(certificationId, term, domain).then(show, fail),
      TYPING_PAUSE_MS,
    );
    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [certificationId, term, domain, isFiltered, attempt]);

  return {
    search,
    setSearch,
    domain,
    setDomain,
    rules: isFiltered ? found : allRules,
    problem: isFiltered ? problem : null,
    retry: () => setAttempt(count => count + 1),
  };
}
