/** Interface languages, as BCP 47 tags. Each one has its texts in messages/<tag>.json. */
export const LOCALES = ["it", "en"] as const;

export type Locale = (typeof LOCALES)[number];

/** For who asks only for languages the interface does not have. */
export const DEFAULT_LOCALE: Locale = "en";

/** Keeps the language chosen in this browser, for who has no account or is signed out. */
export const LOCALE_COOKIE = "certprep_locale";
