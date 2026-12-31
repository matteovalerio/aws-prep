import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE } from "../locales";
import { browserLanguages, resolveLocale } from "../resolve-locale";

describe("resolveLocale", () => {
  it("takes the first language the interface has", () => {
    expect(resolveLocale(["it", "en"])).toBe("it");
    expect(resolveLocale(["en", "it"])).toBe("en");
    expect(resolveLocale(["ja", "it", "en"])).toBe("it");
  });

  it("serves a regional variant with its language", () => {
    expect(resolveLocale(["it-CH", "en"])).toBe("it");
    expect(resolveLocale(["en-GB", "it"])).toBe("en");
  });

  it("skips what is missing or is not a language", () => {
    expect(resolveLocale([null, undefined, "", "*", "not a tag", "it"])).toBe("it");
  });

  it("falls back to the default", () => {
    expect(resolveLocale([])).toBe(DEFAULT_LOCALE);
    expect(resolveLocale(["ja"])).toBe(DEFAULT_LOCALE);
  });
});

describe("browserLanguages", () => {
  it("orders by preference", () => {
    expect(browserLanguages("en;q=0.5, it-IT, it;q=0.9")).toEqual(["it-IT", "it", "en"]);
  });

  it("accepts a request without the header", () => {
    expect(browserLanguages(null)).toEqual([]);
  });
});
