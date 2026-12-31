"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { CONCEPT_LENGTH } from "@/lib/study/practice-choice";
import type { SessionResult } from "@/lib/study/results";
import { questionsToReview, REVIEW_FILTERS } from "@/lib/study/review";
import type { ConceptInfo } from "@/server/content/concepts";
import { Card } from "@/ui/Card";
import { FilterButton } from "@/ui/FilterButton";
import { useStartPractice } from "../session/use-start-practice";
import { ReviewedQuestion } from "./ReviewedQuestion";

/** The questions of a completed session, to open one by one. */
export function QuestionReview({
  certificationId,
  sessionId,
  questions,
  concepts,
  questionLocale,
}: {
  certificationId: string;
  sessionId: string;
  questions: SessionResult["questions"];
  /** All those of the certification. */
  concepts: ConceptInfo[];
  /** Language of the questions. */
  questionLocale: string;
}) {
  const t = useTranslations("QuestionReview");
  const lists = REVIEW_FILTERS.map(name => ({ name, list: questionsToReview(questions, name) }));
  const [filter, setFilter] = useState(
    () => lists.find(({ list }) => list.length > 0)?.name ?? "all",
  );
  const { start, starting, dialog } = useStartPractice();
  const practiceConcept = ({ id }: ConceptInfo) =>
    start({ kind: "concept", certificationId, concept: id, length: CONCEPT_LENGTH });
  const shown = questionsToReview(questions, filter);

  return (
    <Card title={t("title")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-compact text-ink-muted">{t("order")}</p>
        <div className="flex flex-wrap gap-2">
          {lists.map(({ name, list }) => (
            <FilterButton key={name} selected={name === filter} onSelect={() => setFilter(name)}>
              {t(`filters.${name}`, { count: list.length })}
            </FilterButton>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="text-ink-soft">{t(`empty.${filter}`)}</p>
      ) : (
        <ol>
          {shown.map(question => (
            <li key={question.position} className="border-t border-line py-1">
              <ReviewedQuestion
                sessionId={sessionId}
                question={question}
                concepts={concepts.filter(({ id }) => question.concepts.includes(id))}
                practice={{ starting, start: practiceConcept }}
                locale={questionLocale}
              />
            </li>
          ))}
        </ol>
      )}
      {dialog}
    </Card>
  );
}
