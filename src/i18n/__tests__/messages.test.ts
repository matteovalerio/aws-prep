import { readdirSync, readFileSync } from "node:fs";
import { type MessageFormatElement, parse, TYPE } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";
import { LOCALES } from "../locales";

const FOLDER = new URL("../messages/", import.meta.url);
const REFERENCE = "en";

type Messages = { [key: string]: string | Messages };

/** ["UiPage.title", "Interface elements"] and so on, for every text in the file. */
function readTexts(locale: string): [string, string][] {
  const flatten = (messages: Messages, prefix: string): [string, string][] =>
    Object.entries(messages).flatMap(([key, value]) =>
      typeof value === "string" ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
    );
  return flatten(JSON.parse(readFileSync(new URL(`${locale}.json`, FOLDER), "utf8")), "");
}

/** The values and tags the component must pass. Throws when the text is not valid ICU. */
function findArguments(elements: MessageFormatElement[]): string[] {
  const names = elements.flatMap(element => {
    if (element.type === TYPE.literal || element.type === TYPE.pound) return [];
    if (element.type === TYPE.tag) {
      return [`<${element.value}>`, ...findArguments(element.children)];
    }
    if (element.type === TYPE.plural || element.type === TYPE.select) {
      const options = Object.values(element.options);
      return [element.value, ...options.flatMap(option => findArguments(option.value))];
    }
    return [element.value];
  });
  return [...new Set(names)].sort();
}

const argumentsByKey = (locale: string) =>
  Object.fromEntries(readTexts(locale).map(([key, text]) => [key, findArguments(parse(text))]));

describe("messages", () => {
  it("has one file for each language", () => {
    const files = readdirSync(FOLDER).sort();
    expect(files).toEqual(LOCALES.map(locale => `${locale}.json`).sort());
  });

  it.each(LOCALES)("%s has every text, none empty, with the same values", locale => {
    expect(argumentsByKey(locale)).toEqual(argumentsByKey(REFERENCE));
    expect(readTexts(locale).filter(([, text]) => !text.trim())).toEqual([]);
  });
});
