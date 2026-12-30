"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Runner } from "@/components/Runner";
import { useGoHome } from "@/hooks/use-go-home";
import { useCertPath } from "@/state/cert-context";
import { useSession } from "@/state/session-context";

export default function SessionPage() {
  const { run, finish } = useSession();
  const router = useRouter();
  const path = useCertPath();
  const goHome = useGoHome();

  /* sessions live in memory: after a reload there is nothing to resume */
  useEffect(() => {
    if (!run) router.replace(path());
  }, [run, router, path]);

  if (!run) return null;
  return <Runner run={run} onFinish={finish} onQuit={goHome} />;
}
