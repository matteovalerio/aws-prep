/** "auto" follows the device; the other two set data-theme on <html>, read by app.css. */
export const THEMES = ["auto", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = "certprep:theme";

const parseTheme = (value: string | null | undefined): Theme =>
  THEMES.find(theme => theme === value) ?? "auto";

/** Runs in <head>, before the first paint, so that the page never flashes in the other theme. */
export const applySavedThemeScript = `try {
  const theme = localStorage.getItem("${STORAGE_KEY}");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {}`;

const listeners = new Set<() => void>();

function applyTheme(theme: Theme) {
  if (theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  listeners.forEach(notify => notify());
}

export const currentTheme = (): Theme => parseTheme(document.documentElement.dataset.theme);

export function setTheme(theme: Theme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* storage blocked: the choice lasts until the page is closed */
  }
}

function applyThemeFromOtherTab(event: StorageEvent) {
  const cleared = event.key === null;
  if (cleared || event.key === STORAGE_KEY) applyTheme(parseTheme(event.newValue));
}

export function subscribeToTheme(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", applyThemeFromOtherTab);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", applyThemeFromOtherTab);
  };
}
