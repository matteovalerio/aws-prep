"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import type { TaskInfo } from "@/server/content/tasks";
import { practicePath } from "../../../../../../app/sections";
import { readSession } from "../../../../../../study-api";
import { useOpenSession } from "../../../../../use-open-session";
import { PracticeRunner } from "./PracticeRunner";

export interface PracticeRunProps {
  certificationId: string;
  sessionId: string;
  domains: { key: string; label: string }[];
  tasks: TaskInfo[];
  /** Language of the questions. */
  questionLocale: string;
}

/** The practice session in progress, or its result if it has ended. */
export function PracticeRun(props: PracticeRunProps) {
  const { certificationId, sessionId } = props;
  const router = useRouter();
  const openResult = useCallback(() => {
    router.replace(practicePath(certificationId, sessionId));
  }, [router, certificationId, sessionId]);
  const { session, waiting } = useOpenSession({
    texts: useTranslations("PracticeRun"),
    open: useCallback(() => readSession(sessionId), [sessionId]),
    onEnded: openResult,
  });
  return session ? <PracticeRunner {...props} session={session} onEnded={openResult} /> : waiting;
}
