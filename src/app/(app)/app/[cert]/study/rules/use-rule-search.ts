import { useEffect, useState } from "react";
import type { Rule } from "@/lib/study/rules";
import { isSignedOut, readRules } from "../../../../study-api";

const TYPING_PAUSE_MS = 300;

/** How a search ended, and which one it was: the learner may have moved on since. */
interface Outcome {
  search: string;
  problem: "failed" | "signedOut" | null;
}

/** Searches on the server, which also looks in the questions the learner already knows. */
export function useRuleSearch(certificationId: string, allRules: Rule[]) {
  const [text, setText] = useState("");
  const [domain, setDomain] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState(allRules);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const term = text.trim();
  const isFiltered = term !== "" || domain !== null;
  const search = JSON.stringify([term, domain, attempt]);
  const isOver = outcome?.search === search;

  useEffect(() => {
    if (!isFiltered) return;
    let outdated = false;
    const show = (rules: Rule[]) => {
      if (outdated) return;
      setFound(rules);
      setOutcome({ search, problem: null });
    };
    const fail = (error: unknown) => {
      if (outdated) return;
      setOutcome({ search, problem: isSignedOut(error) ? "signedOut" : "failed" });
    };
    const timer = setTimeout(
      () => readRules(certificationId, term, domain).then(show, fail),
      TYPING_PAUSE_MS,
    );
    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [certificationId, term, domain, isFiltered, search]);

  return {
    text,
    setText,
    domain,
    setDomain,
    /** Those of the previous search while `searching`. */
    rules: isFiltered ? found : allRules,
    searching: isFiltered && !isOver,
    problem: isFiltered && isOver ? outcome.problem : null,
    retry: () => setAttempt(count => count + 1),
  };
}
