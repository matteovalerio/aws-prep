import { useTranslations } from "next-intl";
import type { LearnerChoice } from "@/lib/question-types/choice";
import { optionLetter } from "@/lib/utils";
import { SelectField } from "@/ui/Field";
import type { ProposalProps } from "./ProposedAnswer";

export function ChoiceProposal({ content, answer, onAnswer, locale }: ProposalProps) {
  const t = useTranslations("ChoiceProposal");
  const { options, pick } = content as LearnerChoice;
  const chosen = (answer ?? []) as string[];

  if (!pick) {
    return (
      <SelectField
        label={t("one")}
        value={chosen[0] ?? ""}
        onChange={event => onAnswer(event.target.value ? [event.target.value] : null)}
      >
        <option value="">{t("unknown")}</option>
        {options.map(({ id, text }, index) => (
          <option key={id} value={id} lang={locale}>
            {optionLetter(index)} · {text}
          </option>
        ))}
      </SelectField>
    );
  }

  const toggle = (id: string) => {
    const next = chosen.includes(id) ? chosen.filter(other => other !== id) : [...chosen, id];
    onAnswer(next.length > 0 ? next : null);
  };
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1.5 text-small font-semibold">{t("many", { pick })}</legend>
      {options.map(({ id, text }, index) => (
        <label key={id} className="flex min-h-11 items-start gap-3 py-2 text-compact">
          <input
            type="checkbox"
            checked={chosen.includes(id)}
            disabled={!chosen.includes(id) && chosen.length === pick}
            onChange={() => toggle(id)}
            className="mt-0.5 size-5 shrink-0"
          />
          <span lang={locale} className="min-w-0 wrap-break-word">
            {optionLetter(index)} · {text}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
