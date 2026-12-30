"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { SessionResult } from "@/lib/study/results";
import { questionsToReview, REVIEW_FILTERS } from "@/lib/study/review";
import { Card } from "@/ui/Card";
import { ReviewedQuestion } from "./ReviewedQuestion";

/** The questions of a completed session, to open one by one. */
export function QuestionReview({
  sessionId,
  questions,
  questionLocale,
}: {
  sessionId: string;
  questions: SessionResult["questions"];
  /** Language of the questions. */
  questionLocale: string;
}) {
  const t = useTranslations("QuestionReview");
  const lists = REVIEW_FILTERS.map(name => ({ name, list: questionsToReview(questions, name) }));
  const [filter, setFilter] = useState(
    () => lists.find(({ list }) => list.length > 0)?.name ?? "all",
  );
  const shown = questionsToReview(questions, filter);

  return (
    <Card title={t("title")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-compact text-ink-muted">{t("order")}</p>
        <div className="flex flex-wrap gap-2">
          {lists.map(({ name, list }) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === filter}
              onClick={() => setFilter(name)}
              className="min-h-11 cursor-pointer rounded-full border border-line-strong bg-surface px-3.5 text-small text-ink-soft aria-pressed:border-accent-line aria-pressed:bg-accent-soft aria-pressed:font-semibold aria-pressed:text-on-accent-soft"
            >
              {t(`filters.${name}`, { count: list.length })}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="text-ink-soft">{t(`empty.${filter}`)}</p>
      ) : (
        <ol>
          {shown.map(question => (
            <li key={question.position} className="border-t border-line py-1">
              <ReviewedQuestion sessionId={sessionId} question={question} locale={questionLocale} />
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
