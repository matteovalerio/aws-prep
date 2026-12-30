import type { Preferences } from "@/lib/preferences";

/** "system" follows the device; the other two set data-theme on <html>, read by app.css. */
export type Theme = Preferences["theme"];

const STORAGE_KEY = "certprep:theme";

/**
 * Runs in <head>, before the first paint, so that the page never flashes in the other theme.
 * It also follows a change made in another tab, on every page of the new interface.
 */
export const applySavedThemeScript = `(() => {
  const applySavedTheme = () => {
    try {
      const theme = localStorage.getItem("${STORAGE_KEY}");
      if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
      else delete document.documentElement.dataset.theme;
    } catch {
      /* storage blocked: follow the device */
    }
  };
  applySavedTheme();
  addEventListener("storage", applySavedTheme);
})()`;

export function currentTheme(): Theme {
  const { theme } = document.documentElement.dataset;
  return theme === "light" || theme === "dark" ? theme : "system";
}

export function setTheme(theme: Theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* storage blocked: the choice lasts until the page is closed */
  }
}

export function subscribeToTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
