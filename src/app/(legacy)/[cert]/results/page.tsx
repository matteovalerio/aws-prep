"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CONCEPT_DRILL, Result } from "@/components/Result";
import { useGoHome } from "@/hooks/use-go-home";
import { drillSet } from "@/lib/session";
import { useBank, useCertPath } from "@/state/cert-context";
import { useSession } from "@/state/session-context";

export default function ResultsPage() {
  const bank = useBank();
  const { result, start } = useSession();
  const router = useRouter();
  const path = useCertPath();
  const goHome = useGoHome();

  useEffect(() => {
    if (!result) router.replace(path());
  }, [result, router, path]);

  if (!result) return null;
  return (
    <Result
      payload={result}
      onHome={goHome}
      onRedo={() => router.push(path(result.mode === "exam" ? "/exam" : "/practice"))}
      onDrill={ids => start(drillSet(bank, ids), "practice")}
      onConcept={label =>
        start(drillSet(bank, bank.conceptIndex.byConcept[label] || [], CONCEPT_DRILL), "practice")
      }
    />
  );
}
