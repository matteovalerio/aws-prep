"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import type { ExamSize } from "@/lib/study/exam-length";
import type { SessionState } from "@/lib/study/session";
import { examPath } from "../../../../../../app/sections";
import { readSession } from "../../../../../../study-api";
import { useOpenSession } from "../../../../../use-open-session";
import { ExamRunner } from "./ExamRunner";
import { getSaveQueue } from "./save-queues";

export interface ExamRunProps {
  certificationId: string;
  sessionId: string;
  size: ExamSize;
  /** Language of the questions. */
  questionLocale: string;
}

/** The exam in progress, or its result if it has ended. */
export function ExamRun(props: ExamRunProps) {
  const { certificationId, sessionId } = props;
  const router = useRouter();

  const openResult = useCallback(() => {
    router.replace(examPath(certificationId, sessionId));
  }, [router, certificationId, sessionId]);

  const { session, waiting } = useOpenSession({
    texts: useTranslations("ExamRun"),
    open: useCallback(() => openExam(sessionId), [sessionId]),
    onEnded: openResult,
  });
  return session ? <ExamRunner {...props} session={session} onEnded={openResult} /> : waiting;
}

/** First sends the answers left behind by a previous visit, if any. */
async function openExam(sessionId: string): Promise<SessionState> {
  await getSaveQueue(sessionId).flush();
  return readSession(sessionId);
}
