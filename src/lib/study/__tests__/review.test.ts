import { describe, expect, it } from "vitest";
import type { SessionResult } from "../results";
import { questionsToReview, type ReviewFilter, verdictOf } from "../review";

const question = (
  position: number,
  score: number | null,
  { flagged = false, answered = true } = {},
): SessionResult["questions"][number] => ({
  position,
  prompt: "",
  domain: "net",
  task: null,
  concepts: [],
  answered,
  flagged,
  score,
});

const questions = [
  question(1, 1),
  question(2, 1, { flagged: true }),
  question(3, 0),
  question(4, null),
  question(5, 0, { answered: false, flagged: true }),
  question(6, 0.5),
];

describe("questionsToReview", () => {
  it.each<[ReviewFilter, number[]]>([
    ["wrong", [3, 5, 6]],
    ["flagged", [5, 2]],
    ["all", [3, 5, 6, 2, 1, 4]],
  ])("lists %s questions, the most useful first", (filter, positions) => {
    expect(questionsToReview(questions, filter).map(q => q.position)).toEqual(positions);
  });
});

describe("verdictOf", () => {
  it("tells a question left blank from a wrong answer, and one still to be evaluated", () => {
    expect(questions.map(verdictOf)).toEqual([
      "right",
      "right",
      "wrong",
      "pending",
      "blank",
      "wrong",
    ]);
  });
});
