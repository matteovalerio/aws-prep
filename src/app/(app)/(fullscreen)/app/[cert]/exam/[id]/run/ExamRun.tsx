"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import type { ExamSize } from "@/lib/study/exam-length";
import type { SessionState } from "@/lib/study/session";
import { Button } from "@/ui/Button";
import { examPath } from "../../../../../../app/sections";
import { readSession } from "../../../../../../study-api";
import { ExamRunner } from "./ExamRunner";
import { getSaveQueue } from "./save-queues";

export interface ExamRunProps {
  certificationId: string;
  sessionId: string;
  size: ExamSize;
  /** Language of the questions. */
  questionLocale: string;
}

/** Reads the exam from the browser and not from the page: going back in the history shows
    an old copy of the page, with the time and the answers of when it was opened. */
export function ExamRun(props: ExamRunProps) {
  const { certificationId, sessionId } = props;
  const t = useTranslations("ExamRun");
  const router = useRouter();
  const [session, setSession] = useState<SessionState | null>(null);
  const [failed, setFailed] = useState(false);

  const openResult = useCallback(() => {
    router.replace(examPath(certificationId, sessionId));
  }, [router, certificationId, sessionId]);

  const load = useCallback(() => {
    openExam(sessionId).then(
      state => (state.status === "open" ? setSession(state) : openResult()),
      () => setFailed(true),
    );
  }, [sessionId, openResult]);
  useEffect(load, [load]);

  if (session) return <ExamRunner {...props} session={session} onEnded={openResult} />;
  return (
    <main className="mx-auto flex max-w-page flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <p role="status">{failed ? t("failed") : t("loading")}</p>
      {failed && (
        <Button
          onClick={() => {
            setFailed(false);
            load();
          }}
        >
          {t("retry")}
        </Button>
      )}
    </main>
  );
}

/** First sends the answers left behind by a previous visit, if any. */
async function openExam(sessionId: string): Promise<SessionState> {
  await getSaveQueue(sessionId).flush();
  return readSession(sessionId);
}
