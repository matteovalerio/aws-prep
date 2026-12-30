import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import type { SessionRequest, SessionState } from "@/lib/study/session";
import { Button, ButtonLink } from "@/ui/Button";
import { Dialog } from "@/ui/Dialog";
import { runPath } from "../app/sections";
import {
  isConflict,
  isSignedOut,
  readOpenSession,
  StudyApiError,
  startSession,
} from "../study-api";

type Problem = "failed" | "signedOut" | "noQuestions" | SessionState;

/** Starts a practice session and opens it. The dialog says what prevents it: often another
    session still open, because there can be only one. */
export function useStartPractice(): {
  start: (request: SessionRequest) => Promise<void>;
  starting: boolean;
  dialog: ReactNode;
} {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const start = async (request: SessionRequest) => {
    setStarting(true);
    try {
      router.push(runPath(await startSession(request)));
    } catch (error) {
      setProblem(await findProblem(error, request.certificationId));
      setStarting(false);
    }
  };

  return {
    start,
    starting,
    dialog: problem && <ProblemDialog problem={problem} onClose={() => setProblem(null)} />,
  };
}

async function findProblem(error: unknown, certificationId: string): Promise<Problem> {
  if (isSignedOut(error)) return "signedOut";
  if (error instanceof StudyApiError && error.issues.includes("no_questions")) return "noQuestions";
  if (!isConflict(error)) return "failed";
  const open = await readOpenSession(certificationId).catch(() => null);
  return open ?? "failed";
}

function ProblemDialog({ problem, onClose }: { problem: Problem; onClose: () => void }) {
  const t = useTranslations("StartPractice");
  const openSession = typeof problem === "string" ? null : problem;
  const text = openSession?.kind === "exam" ? "openExam" : "openPractice";
  return (
    <Dialog title={openSession ? t("openTitle") : t("title")} onClose={onClose}>
      <p className="text-ink-soft">{t(typeof problem === "string" ? problem : text)}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="neutral" onClick={onClose}>
          {t("close")}
        </Button>
        {openSession && <ButtonLink href={runPath(openSession)}>{t("resume")}</ButtonLink>}
      </div>
    </Dialog>
  );
}
