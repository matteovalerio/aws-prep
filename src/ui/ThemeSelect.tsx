"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { SelectField } from "./Field";
import { currentTheme, setTheme, subscribeToTheme, type Theme } from "./theme";

const OPTIONS: Theme[] = ["system", "light", "dark"];

export function ThemeSelect() {
  const t = useTranslations("ThemeSelect");
  const theme = useSyncExternalStore(subscribeToTheme, currentTheme, () => "system");
  return (
    <SelectField
      label={t("label")}
      value={theme}
      onChange={event => setTheme(event.target.value as Theme)}
    >
      {OPTIONS.map(option => (
        <option key={option} value={option}>
          {t(option)}
        </option>
      ))}
    </SelectField>
  );
}
