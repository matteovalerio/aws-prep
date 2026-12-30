"use client";

import { useSyncExternalStore } from "react";
import { SelectField } from "./Field";
import { currentTheme, setTheme, subscribeToTheme, THEMES, type Theme } from "./theme";

const LABELS: Record<Theme, string> = {
  auto: "Automatico (come il dispositivo)",
  light: "Chiaro",
  dark: "Scuro",
};

export function ThemeSelect() {
  const theme = useSyncExternalStore(subscribeToTheme, currentTheme, () => "auto");
  return (
    <SelectField
      label="Tema"
      value={theme}
      onChange={event => setTheme(event.target.value as Theme)}
    >
      {THEMES.map(option => (
        <option key={option} value={option}>
          {LABELS[option]}
        </option>
      ))}
    </SelectField>
  );
}
