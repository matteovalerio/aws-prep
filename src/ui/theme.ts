/** "auto" follows the device; the other two set data-theme on <html>, read by app.css. */
export const THEMES = ["auto", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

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

export const currentTheme = (): Theme =>
  THEMES.find(theme => theme === document.documentElement.dataset.theme) ?? "auto";

export function setTheme(theme: Theme) {
  if (theme === "auto") delete document.documentElement.dataset.theme;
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
