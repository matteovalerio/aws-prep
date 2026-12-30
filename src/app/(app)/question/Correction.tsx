import { useTranslations } from "next-intl";
import type { Outcome, SessionQuestion } from "@/lib/study/session";
import { AnswerReview } from "./AnswerReview";

/** The right answer next to the learner's, with the reason and the rule to remember. */
export function Correction({
  question: { type, content, answer },
  outcome: { solution, explanation, takeaway },
  locale,
}: {
  question: SessionQuestion;
  outcome: Outcome;
  /** Language of the question. */
  locale: string;
}) {
  const t = useTranslations("Correction");
  return (
    <>
      <AnswerReview
        type={type}
        content={content}
        answer={answer}
        solution={solution}
        locale={locale}
      />
      <div className="flex flex-col gap-4 rounded-panel bg-page p-5">
        <div>
          <h3 className="mb-2 font-sans text-body">{t("why")}</h3>
          <p lang={locale} className="text-compact leading-relaxed text-ink-soft">
            {explanation}
          </p>
        </div>
        <div>
          <h3 className="mb-2 font-sans text-body">{t("rule")}</h3>
          <p lang={locale} className="text-compact font-medium">
            {takeaway}
          </p>
        </div>
      </div>
    </>
  );
}
