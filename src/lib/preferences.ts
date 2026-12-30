import { z } from "zod";

export const THEMES = ["system", "light", "dark"] as const;

export function isLanguageTag(value: string): boolean {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}

const languageTag = z.string().max(35).refine(isLanguageTag);

const certificationId = z.string().regex(/^[a-z0-9-]+$/);

/** From 2000 on: Postgres has no year 0, which ISO dates allow. */
const examDate = z.iso.date().refine(day => day >= "2000-01-01");

const preferences = z.strictObject({
  /** Interface language, as a BCP 47 tag. Null follows the browser. */
  locale: languageTag.nullable(),
  theme: z.enum(THEMES),
  activeCertificationId: certificationId.nullable(),
  /** Day of the exam ("2027-01-21") by certification id. */
  examDates: z.record(certificationId, examDate),
});

export type Preferences = z.infer<typeof preferences>;

/** Only what changes. A null exam date removes it, a certification left out keeps its own. */
export const preferencesUpdate = preferences
  .extend({ examDates: z.record(certificationId, examDate.nullable()) })
  .partial();

export type PreferencesUpdate = z.infer<typeof preferencesUpdate>;

export const DEFAULT_PREFERENCES: Preferences = {
  locale: null,
  theme: "system",
  activeCertificationId: null,
  examDates: {},
};
