import { useTranslations } from "next-intl";
import type { LearnerChoice, LearnerSolution } from "@/lib/question-types/choice";
import { optionLetter } from "@/lib/utils";
import type { ReviewProps } from "./AnswerReview";

const RIGHT = {
  box: "border-success-line inset-ring-1 inset-ring-success-line bg-success-soft",
  letter: "border-transparent bg-success text-on-success",
  note: "text-on-success-soft",
};
const WRONG = {
  box: "border-warning-line inset-ring-1 inset-ring-warning-line bg-warning-soft",
  letter: "border-transparent bg-warning text-on-warning",
  note: "text-on-warning-soft",
};
const NEUTRAL = { box: "border-line", letter: "border-line-strong text-ink-soft", note: "" };

/** Every option, with the right ones and those the learner chose. */
export function ChoiceReview({ content, answer, solution, locale }: ReviewProps) {
  const t = useTranslations("ChoiceReview");
  const { options } = content as LearnerChoice;
  const { correct } = solution as LearnerSolution;
  const chosen = (answer ?? []) as string[];

  const describe = (id: string) => {
    const isChosen = chosen.includes(id);
    if (correct.includes(id)) {
      return { colors: RIGHT, note: isChosen ? t("yoursAndCorrect") : t("correct") };
    }
    return isChosen ? { colors: WRONG, note: t("yours") } : { colors: NEUTRAL, note: null };
  };

  return (
    <ul className="flex flex-col gap-2">
      {options.map(({ id, text }, index) => {
        const { colors, note } = describe(id);
        return (
          <li
            key={id}
            className={`flex items-start gap-3.5 rounded-panel border px-4 py-3.5 ${colors.box}`}
          >
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full border text-small font-semibold ${colors.letter}`}
            >
              {optionLetter(index)}
            </span>
            <span className="min-w-0 flex-1 wrap-break-word">
              <span lang={locale}>{text}</span>
              {note && <strong className={`mt-1 block text-small ${colors.note}`}>{note}</strong>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
