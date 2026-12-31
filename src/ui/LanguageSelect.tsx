"use client";

import { useLocale, useTranslations } from "next-intl";
import { startTransition, useOptimistic, useState } from "react";
import { chooseLocale } from "@/i18n/actions";
import { LOCALES, type Locale } from "@/i18n/locales";
import { SelectField } from "./Field";

/** The language's name in that language, so that anyone can find their own. */
function ownName(locale: Locale): string {
  const name = new Intl.DisplayNames(locale, { type: "language" }).of(locale) ?? locale;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

const MESSAGE = "text-small text-on-warning-soft not-empty:mt-1.5";
/** Over the page, so that it does not move the toolbar around it. */
const FLOATING_MESSAGE =
  "absolute top-full right-0 z-10 mt-1 w-56 rounded-nav border border-warning-line-soft bg-warning-soft px-3 py-2 text-small text-on-warning-soft empty:hidden";

export function LanguageSelect({ compact }: { compact?: boolean }) {
  const t = useTranslations("LanguageSelect");
  const locale = useLocale();
  const [selected, setSelected] = useOptimistic(locale);
  const [failed, setFailed] = useState(false);

  const choose = (choice: Locale) => {
    // Outside the transition, which would keep the old message until the save ends.
    setFailed(false);
    startTransition(async () => {
      setSelected(choice);
      try {
        await chooseLocale(choice);
      } catch {
        setFailed(true);
      }
    });
  };

  return (
    <div className="relative">
      <SelectField
        compact={compact}
        label={t("label")}
        value={selected}
        onChange={event => choose(event.target.value as Locale)}
        onBlur={() => setFailed(false)}
      >
        {LOCALES.map(option => (
          <option key={option} value={option} lang={option}>
            {ownName(option)}
          </option>
        ))}
      </SelectField>
      <p role="status" className={compact ? FLOATING_MESSAGE : MESSAGE}>
        {failed && t("saveFailed")}
      </p>
    </div>
  );
}
