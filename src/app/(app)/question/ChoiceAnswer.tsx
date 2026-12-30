"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId } from "react";
import type { LearnerChoice } from "@/lib/question-types/choice";
import { optionLetter } from "@/lib/utils";
import type { AnswerProps } from "./AnswerField";

/** Options to choose from: one, or as many as `pick`. The keys 1-9 choose them too. */
export function ChoiceAnswer({ content, answer, onAnswer, locale }: AnswerProps) {
  const t = useTranslations("ChoiceAnswer");
  const name = useId();
  const { options, pick } = content as LearnerChoice;
  const chosen = (answer ?? []) as string[];

  const choose = (id: string) => {
    if (!pick) return onAnswer([id]);
    const next = chosen.includes(id)
      ? chosen.filter(other => other !== id)
      : // One too many drops the first one chosen.
        [...chosen, id].slice(-pick);
    onAnswer(next.length > 0 ? next : null);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const isBehindDialog = document.querySelector("dialog[open]") !== null;
      if (isBehindDialog) return;
      const option = /^[1-9]$/.test(event.key) ? options[Number(event.key) - 1] : undefined;
      if (option) choose(option.id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-small font-semibold text-ink-muted">
        {pick ? t("chooseMany", { pick, missing: pick - chosen.length }) : t("chooseOne")}
      </legend>
      {options.map(({ id, text }, index) => (
        <label
          key={id}
          className="flex cursor-pointer items-start gap-3.5 rounded-panel border border-line bg-surface px-4 py-3.5 hover:border-line-strong has-checked:border-accent-line has-checked:bg-accent-soft has-checked:inset-ring-1 has-checked:inset-ring-accent-line has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-line"
        >
          <input
            type={pick ? "checkbox" : "radio"}
            name={name}
            checked={chosen.includes(id)}
            onChange={() => choose(id)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-small font-semibold text-ink-soft peer-checked:border-transparent peer-checked:bg-accent peer-checked:text-on-accent"
          >
            {optionLetter(index)}
          </span>
          <span lang={locale} className="min-w-0 flex-1 wrap-break-word">
            {text}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
