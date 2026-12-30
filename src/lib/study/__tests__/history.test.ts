import { expect, it } from "vitest";
import { isMistake, toHistory } from "../history";

const after = (...results: boolean[]) =>
  toHistory(results.map(correct => ({ questionId: "q1", correct }))).get("q1");

it("counts answers, mistakes and the current streak", () => {
  expect(after(true, false, true)).toEqual({ seen: 3, lapses: 1, streak: 1 });
});

it.each([
  [[], false],
  [[true], false],
  [[false], true],
  [[false, true], true],
  [[false, true, true], false],
  [[false, true, true, false], true],
])("after %j, is it still a mistake? %s", (results, expected) => {
  expect(isMistake(after(...results))).toBe(expected);
});
