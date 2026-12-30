import { expect, it } from "vitest";
import { formatDay } from "../format-day";

const NOW = new Date(2027, 0, 10, 20);
const say = (locale: string, day: number, hour: number) =>
  formatDay(locale, new Date(2027, 0, day, hour), NOW);

it("goes by the calendar, not by the hours left", () => {
  expect(say("it", 10, 23)).toBe("oggi");
  expect(say("it", 11, 6)).toBe("domani");
  expect(say("it", 13, 20)).toBe("tra 3 giorni");
  expect(say("en", 11, 23)).toBe("tomorrow");
});
