import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { isLanguageTag } from "@/lib/preferences";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./locales";

/** The first requested language the interface has: "en-GB" is served by "en". */
export function resolveLocale(requested: (string | null | undefined)[]): Locale {
  const tags = requested.filter(tag => typeof tag === "string").filter(isLanguageTag);
  // "lookup" respects the order; the default "best fit" can prefer a later language.
  return match(tags, LOCALES, DEFAULT_LOCALE, { algorithm: "lookup" }) as Locale;
}

/** The languages in an Accept-Language header, preferred first. */
export function browserLanguages(acceptLanguage: string | null): string[] {
  if (!acceptLanguage) return [];
  return new Negotiator({ headers: { "accept-language": acceptLanguage } }).languages();
}
