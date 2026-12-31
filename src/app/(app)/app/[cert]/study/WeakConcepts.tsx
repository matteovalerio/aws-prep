"use client";

import { useTranslations } from "next-intl";
import { CONCEPT_LENGTH } from "@/lib/study/practice-choice";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { useStartPractice } from "../../../session/use-start-practice";

/** The topics that cross domains where the learner gets most answers wrong. */
export function WeakConcepts({
  certificationId,
  concepts,
  passMark,
}: {
  certificationId: string;
  /** From the weakest. */
  concepts: { id: string; label: string; percent: number; questions: number }[];
  passMark: number;
}) {
  const t = useTranslations("WeakConcepts");
  const { start, starting, dialog } = useStartPractice();
  if (concepts.length === 0) {
    return (
      <Card title={t("title")}>
        <p className="text-ink-soft">{t("empty")}</p>
      </Card>
    );
  }
  return (
    <Card title={t("title")}>
      <p className="text-compact text-ink-muted">{t("text", { share: passMark / 100 })}</p>
      <ul>
        {concepts.map(({ id, label, percent, questions }) => (
          <li
            key={id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3"
          >
            <span className="flex-[1_1_13rem] font-medium">{label}</span>
            <span
              className={`font-semibold ${percent < passMark ? "text-on-warning-soft" : "text-ink-soft"}`}
            >
              {t("percent", { share: percent / 100 })}
            </span>
            <Button
              variant="secondary"
              aria-label={t("practiceLabel", {
                concept: label,
                count: Math.min(questions, CONCEPT_LENGTH),
              })}
              aria-disabled={starting}
              onClick={() =>
                start({ kind: "concept", certificationId, concept: id, length: CONCEPT_LENGTH })
              }
            >
              {t("practice", { count: Math.min(questions, CONCEPT_LENGTH) })}
            </Button>
          </li>
        ))}
      </ul>
      {dialog}
    </Card>
  );
}
