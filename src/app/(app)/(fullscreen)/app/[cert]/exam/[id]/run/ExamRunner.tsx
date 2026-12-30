"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SessionState } from "@/lib/study/session";
import { Button } from "@/ui/Button";
import { sectionPath } from "../../../../../../app/sections";
import { useQuestionKeys } from "../../../../../../question/use-question-keys";
import { QuitDialog, SubmitDialog } from "./EndDialogs";
import { ExamHeader } from "./ExamHeader";
import type { ExamRunProps } from "./ExamRun";
import { QuestionCard } from "./QuestionCard";
import { QuestionMap } from "./QuestionMap";
import { useExamEnd } from "./use-exam-end";
import { useExamQuestions } from "./use-exam-questions";
import { useTimeLeft } from "./use-time-left";

export function ExamRunner({
  certificationId,
  size,
  questionLocale,
  session,
  onEnded,
}: ExamRunProps & { session: SessionState; onEnded: () => void }) {
  const router = useRouter();
  const exam = useExamQuestions(session, onEnded);
  const secondsLeft = useTimeLeft(session.secondsLeft ?? 0, exam.refresh);
  const { marks, position, question } = exam;
  const total = marks.length;
  const timeIsUp = secondsLeft === 0;
  const end = useExamEnd({
    sessionId: session.id,
    saveAll: exam.saveAll,
    onSubmitted: onEnded,
    onQuit: () => router.replace(sectionPath(certificationId, "exam")),
  });
  const card = useRef<HTMLElement>(null);

  const goTo = (next: number) => {
    if (next < 1 || next > total) return;
    exam.goTo(next);
    // Away from the button just used, so Enter goes on and screen readers read the question.
    card.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
  const goOn = () => (position === total ? end.ask("submit") : goTo(position + 1));
  const toggleFlag = () => exam.change({ flagged: !question?.flagged });

  useQuestionKeys({
    enabled: !timeIsUp,
    onNext: () => goTo(position + 1),
    onPrevious: () => goTo(position - 1),
    onEnter: goOn,
    onFlag: toggleFlag,
  });

  if (timeIsUp) return <TimeIsUp submit={end.submit} />;

  return (
    <>
      <ExamHeader
        position={position}
        total={total}
        size={size}
        secondsLeft={secondsLeft}
        onQuit={() => end.ask("quit")}
        onSubmit={() => end.ask("submit")}
      />
      <main className="mx-auto flex max-w-page flex-wrap items-start gap-6 px-4 pt-6 pb-16 sm:px-6">
        <QuestionCard
          ref={card}
          exam={exam}
          locale={questionLocale}
          onToggleFlag={toggleFlag}
          onPrevious={() => goTo(position - 1)}
          onNext={goOn}
        />
        <QuestionMap marks={marks} current={position} onOpen={goTo} />
      </main>
      {end.asking === "submit" && (
        <SubmitDialog
          marks={marks}
          secondsLeft={secondsLeft}
          busy={end.busy}
          failed={end.failed}
          onClose={() => end.ask(null)}
          onConfirm={() => end.confirm("submit")}
        />
      )}
      {end.asking === "quit" && (
        <QuitDialog
          busy={end.busy}
          failed={end.failed}
          onClose={() => end.ask(null)}
          onConfirm={() => end.confirm("quit")}
        />
      )}
    </>
  );
}

/** The server has already submitted the exam. This sends the last answers, in case its clock
    has a moment left, and opens the result. */
function TimeIsUp({ submit }: { submit: () => Promise<void> }) {
  const t = useTranslations("ExamRunner");
  const [failed, setFailed] = useState(false);
  const openResult = useCallback(() => {
    submit().catch(() => setFailed(true));
  }, [submit]);
  useEffect(openResult, [openResult]);

  return (
    <main className="mx-auto flex max-w-page flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <h1 className="text-title">{t("timeIsUp")}</h1>
      <p role="status" className="text-ink-soft">
        {failed ? t("resultFailed") : t("openingResult")}
      </p>
      {failed && (
        <Button
          onClick={() => {
            setFailed(false);
            openResult();
          }}
        >
          {t("retry")}
        </Button>
      )}
    </main>
  );
}
