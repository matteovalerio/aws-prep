import { expect, it } from "vitest";
import { isMistake, toHistory } from "../history";

const after = (...results: boolean[]) =>
  toHistory(results.map(right => ({ questionId: "q1", score: right ? 1 : 0 }))).get("q1");

it("counts answers, mistakes and the current streak", () => {
  expect(after(true, false, true)).toEqual({ seen: 3, correct: 2, lapses: 1, streak: 1 });
});

it("counts a partial score as a mistake", () => {
  const history = toHistory([{ questionId: "q1", score: 0.5 }]);
  expect(isMistake(history.get("q1"))).toBe(true);
});

it("leaves the streak alone until an answer is evaluated", () => {
  const scores = [0, 1, null, 1];
  const history = toHistory(scores.map(score => ({ questionId: "q1", score })));
  expect(history.get("q1")).toEqual({ seen: 4, correct: 2, lapses: 1, streak: 2 });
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
