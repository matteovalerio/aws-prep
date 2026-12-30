import { expect, it } from "vitest";
import { countAnswers } from "../question-stats";

const options = ["a", "b", "c"].map(id => ({ id, text: id }));

it("counts every option of a multiple choice, and ignores the pending ones for the score", () => {
  const stats = countAnswers("multiple-choice", { options, pick: 2 }, [
    { answer: ["a", "b"], score: 1, count: 2 },
    { answer: ["b", "a"], score: 1, count: 1 },
    { answer: ["a"], score: 0, count: 1 },
    { answer: ["c"], score: null, count: 1 },
  ]);
  expect(stats).toEqual({
    answers: 5,
    pending: 1,
    correctPercent: 75,
    items: [
      { id: "a", chosen: 4, percent: 80 },
      { id: "b", chosen: 3, percent: 60 },
      { id: "c", chosen: 1, percent: 20 },
    ],
  });
});

it("has no percentages before the first answer", () => {
  const { answers, correctPercent, items } = countAnswers("single-choice", { options }, []);
  expect([answers, correctPercent, items[0].percent]).toEqual([0, null, null]);
});
