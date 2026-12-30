import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { SessionState } from "@/lib/study/session";
import { sectionPath } from "../../../../../../app/sections";
import { useQuestionKeys } from "../../../../../../question/use-question-keys";
import { PracticeHeader } from "./PracticeHeader";
import { PracticeQuestion } from "./PracticeQuestion";
import type { PracticeRunProps } from "./PracticeRun";
import { usePractice } from "./use-practice";

/** An Enter pressed twice must not skip the correction: there is no way back to it. */
const MIN_READING_MS = 600;

export function PracticeRunner({
  certificationId,
  domains,
  tasks,
  questionLocale,
  session,
  onEnded,
}: PracticeRunProps & { session: SessionState; onEnded: () => void }) {
  const router = useRouter();
  const practice = usePractice(session, onEnded);
  const { marks, position, question, isUnsaved, problem, busy } = practice;
  const card = useRef<HTMLElement>(null);
  /** Away from the button just used, so Enter goes on and screen readers read the question. */
  const focusCard = () => card.current?.focus({ preventScroll: true });

  const confirm = () => {
    focusCard();
    practice.confirm();
  };
  const goOn = async () => {
    if (position === marks.length) {
      if (await practice.end("submit")) onEnded();
      return;
    }
    practice.goOn();
    focusCard();
    window.scrollTo({ top: 0 });
  };
  const quit = async () => {
    if (await practice.end("quit")) router.replace(sectionPath(certificationId, "study"));
  };

  const hasOutcome = Boolean(question?.outcome);
  const outcomeShownAt = useRef(0);
  useEffect(() => {
    if (hasOutcome) outcomeShownAt.current = Date.now();
  }, [hasOutcome]);
  const goOnUnlessTooSoon = () => {
    if (Date.now() - outcomeShownAt.current >= MIN_READING_MS) goOn();
  };

  useQuestionKeys({
    onEnter: hasOutcome ? goOnUnlessTooSoon : confirm,
    onFlag: practice.toggleFlag,
  });

  const canRetry = isUnsaved && problem === "answer" && busy === null;
  useEffect(() => {
    if (!canRetry) return;
    window.addEventListener("online", practice.confirm);
    return () => window.removeEventListener("online", practice.confirm);
  });

  return (
    <>
      <PracticeHeader marks={marks} position={position} busy={busy !== null} onQuit={quit} />
      <main className="mx-auto max-w-reading px-4 pt-6 pb-16 sm:px-6">
        <PracticeQuestion
          ref={card}
          practice={practice}
          sessionId={session.id}
          domains={domains}
          tasks={tasks}
          locale={questionLocale}
          onConfirm={confirm}
          onNext={goOn}
        />
      </main>
    </>
  );
}
