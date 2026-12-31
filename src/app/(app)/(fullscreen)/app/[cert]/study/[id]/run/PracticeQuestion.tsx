import { signInAgain } from "../../../../../../sign-in-again";
import { useTranslations } from "next-intl";
import type { Ref } from "react";
import { verdictOf } from "@/lib/study/review";
import type { SessionQuestion } from "@/lib/study/session";
import type { TaskInfo } from "@/server/content/tasks";
import { Button } from "@/ui/Button";
import { Tag } from "@/ui/Tag";
import { AnswerField } from "../../../../../../question/AnswerField";
import { Correction } from "../../../../../../question/Correction";
import { ReportProblem } from "../../../../../../question/ReportProblem";
import type { usePractice } from "./use-practice";

const LEVELS = ["easy", "medium", "hard"] as const;

const VERDICT_COLORS = {
  right: "text-on-success-soft",
  wrong: "text-on-warning-soft",
  blank: "",
  pending: "",
};

export function PracticeQuestion({
  ref,
  practice,
  sessionId,
  domains,
  tasks,
  locale,
  onConfirm,
  onNext,
}: {
  ref: Ref<HTMLElement>;
  practice: ReturnType<typeof usePractice>;
  sessionId: string;
  domains: { key: string; label: string }[];
  tasks: TaskInfo[];
  /** Language of the question. */
  locale: string;
  onConfirm: () => void;
  onNext: () => void;
}) {
  const t = useTranslations("PracticeQuestion");
  const { marks, position, question, draft, busy, problem } = practice;
  const total = marks.length;
  const outcome = question?.outcome;
  const verdict = outcome && verdictOf({ answered: true, score: outcome.score });

  return (
    <div className="flex flex-col gap-4">
      {question && <QuestionTags question={question} domains={domains} tasks={tasks} />}
      <section
        ref={ref}
        tabIndex={-1}
        aria-label={t("label", { position, total })}
        className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 outline-none sm:p-7"
      >
        {question && (
          <p lang={locale} className="text-lead leading-relaxed font-medium whitespace-pre-line">
            {question.prompt}
          </p>
        )}
        <p
          role="status"
          className={`font-semibold empty:hidden ${verdict ? VERDICT_COLORS[verdict] : ""}`}
        >
          {verdict && t(`verdicts.${verdict}`)}
          {!question && !problem && t("loading")}
        </p>
        {question && outcome && (
          <Correction question={question} outcome={outcome} locale={locale} />
        )}
        {question && !outcome && (
          <AnswerField
            key={position}
            type={question.type}
            content={question.content}
            answer={draft.answer}
            onAnswer={practice.choose}
            locale={locale}
          />
        )}
        {problem && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-warning-line-soft bg-warning-soft px-4 py-3 text-on-warning-soft"
          >
            <p className="flex-[1_1_14rem]">{t.rich(`problems.${problem}`, signInAgain)}</p>
            {!question && (
              <Button variant="neutral" onClick={practice.reload}>
                {t("retry")}
              </Button>
            )}
          </div>
        )}
        {question && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <Button
                variant="neutral"
                aria-pressed={question.flagged}
                aria-disabled={busy !== null}
                onClick={event => {
                  practice.toggleFlag();
                  // After a mouse click Enter must go on, not press this button again.
                  if (event.detail > 0) event.currentTarget.blur();
                }}
              >
                {question.flagged ? t("flagged") : t("flag")}
              </Button>
              <ReportProblem sessionId={sessionId} question={question} locale={locale} />
            </div>
            {outcome ? (
              <Button onClick={onNext} disabled={busy !== null}>
                {position === total ? t("finish") : t("next")}
              </Button>
            ) : (
              <Button onClick={onConfirm} disabled={!draft.isComplete || busy !== null}>
                {busy === "answer" ? t("saving") : t(practice.isUnsaved ? "retry" : "confirm")}
              </Button>
            )}
          </div>
        )}
      </section>
      <div className="flex flex-col gap-1 text-small text-ink-muted">
        {verdict === "wrong" && <p>{t("flashcards")}</p>}
        <p className="pointer-coarse:hidden">{t("keys")}</p>
      </div>
    </div>
  );
}

function QuestionTags({
  question: { domain, task, level },
  domains,
  tasks,
}: {
  question: SessionQuestion;
  domains: { key: string; label: string }[];
  tasks: TaskInfo[];
}) {
  const t = useTranslations("PracticeQuestion");
  const taskLabel = tasks.find(({ code }) => code === task)?.label;
  const levelName = LEVELS[level - 1];
  return (
    <div className="flex flex-wrap gap-2">
      <Tag tone="accent">{domains.find(({ key }) => key === domain)?.label ?? domain}</Tag>
      {task && <Tag>{t("task", { task, label: taskLabel ?? "" })}</Tag>}
      {levelName && <Tag>{t("level", { level: levelName })}</Tag>}
    </div>
  );
}
