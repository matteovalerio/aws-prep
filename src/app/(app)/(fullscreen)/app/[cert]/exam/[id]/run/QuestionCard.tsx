import { useTranslations } from "next-intl";
import type { Ref } from "react";
import { Button } from "@/ui/Button";
import { AnswerField } from "../../../../../../question/AnswerField";
import type { useExamQuestions } from "./use-exam-questions";

export function QuestionCard({
  ref,
  exam,
  locale,
  onToggleFlag,
  onPrevious,
  onNext,
}: {
  ref: Ref<HTMLElement>;
  exam: ReturnType<typeof useExamQuestions>;
  /** Language of the question. */
  locale: string;
  onToggleFlag: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const { position, question, loadFailed, saveStatus } = exam;
  const total = exam.marks.length;
  const t = useTranslations("QuestionCard");
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={t("label", { position, total })}
      className="flex min-w-0 flex-[999_1_18rem] flex-col gap-5 rounded-card border border-line bg-surface p-5 outline-none sm:p-7 md:basis-130"
    >
      {question && (
        <>
          <p lang={locale} className="text-lead leading-relaxed font-medium whitespace-pre-line">
            {question.prompt}
          </p>
          <AnswerField
            key={position}
            type={question.type}
            content={question.content}
            answer={question.answer}
            onAnswer={answer => exam.change({ answer })}
            locale={locale}
          />
        </>
      )}
      {!question && !loadFailed && <p role="status">{t("loading")}</p>}
      {loadFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t("loadFailed")}</p>
          <Button variant="secondary" onClick={exam.reload}>
            {t("retry")}
          </Button>
        </div>
      )}

      {saveStatus === "failed" && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-warning-line-soft bg-warning-soft px-4 py-3 text-on-warning-soft"
        >
          <p className="flex-[1_1_14rem]">{t("saveFailed")}</p>
          <Button variant="neutral" onClick={exam.saveAll}>
            {t("retry")}
          </Button>
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-3">
        <Button
          variant="neutral"
          aria-pressed={question?.flagged ?? false}
          disabled={!question}
          onClick={event => {
            onToggleFlag();
            // After a mouse click Enter must go on, not press this button again.
            if (event.detail > 0) event.currentTarget.blur();
          }}
        >
          {question?.flagged ? t("flagged") : t("flag")}
        </Button>
        <div className="flex flex-wrap gap-3">
          <Button variant="neutral" onClick={onPrevious} disabled={position === 1}>
            {t("previous")}
          </Button>
          <Button onClick={onNext}>{position === total ? t("submit") : t("next")}</Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 text-small text-ink-muted">
        <p>
          {t("canChange")} {/* Only when it takes long, or it would flash at every answer. */}
          <span
            aria-hidden={saveStatus !== "saving"}
            className={`font-semibold transition-opacity ${saveStatus === "saving" ? "delay-1000" : "opacity-0"}`}
          >
            {t("saving")}
          </span>
        </p>
        <p className="pointer-coarse:hidden">{t("keys")}</p>
      </div>
    </section>
  );
}
