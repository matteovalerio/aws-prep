import { z } from "zod";

export const THEMES = ["system", "light", "dark"] as const;

function isLanguageTag(value: string): boolean {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}

const languageTag = z.string().max(35).refine(isLanguageTag);

const preferences = z.strictObject({
  /** Interface language, as a BCP 47 tag. Null follows the browser. */
  locale: languageTag.nullable(),
  theme: z.enum(THEMES),
  activeCertificationId: z.string().nullable(),
  /** Day of the exam ("2027-01-21") by certification id. */
  examDates: z.record(z.string(), z.iso.date()),
});

export type Preferences = z.infer<typeof preferences>;

/** Only what changes. A null exam date removes it, a certification left out keeps its own. */
export const preferencesUpdate = preferences
  .extend({ examDates: z.record(z.string(), z.iso.date().nullable()) })
  .partial();

export type PreferencesUpdate = z.infer<typeof preferencesUpdate>;

export const DEFAULT_PREFERENCES: Preferences = {
  locale: null,
  theme: "system",
  activeCertificationId: null,
  examDates: {},
};
