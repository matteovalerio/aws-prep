"use client";

import { useSyncExternalStore } from "react";
import { SelectField } from "./Field";
import { currentTheme, setTheme, subscribeToTheme, type Theme } from "./theme";

const LABELS: Record<Theme, string> = {
  system: "Automatico (come il dispositivo)",
  light: "Chiaro",
  dark: "Scuro",
};

export function ThemeSelect() {
  const theme = useSyncExternalStore(subscribeToTheme, currentTheme, () => "system");
  return (
    <SelectField
      label="Tema"
      value={theme}
      onChange={event => setTheme(event.target.value as Theme)}
    >
      {Object.entries(LABELS).map(([option, label]) => (
        <option key={option} value={option}>
          {label}
        </option>
      ))}
    </SelectField>
  );
}
