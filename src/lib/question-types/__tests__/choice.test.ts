import { describe, expect, it } from "vitest";
import { questionTypes } from "../index";

const options = [
  { id: "a", text: "Amazon S3" },
  { id: "b", text: "Amazon EFS" },
  { id: "c", text: "Amazon EBS" },
];
const single = { content: { options }, solution: { correct: ["a"] } };
const multiple = { content: { options, pick: 2 }, solution: { correct: ["a", "c"] } };

const isValid = (type: string, question: unknown): boolean =>
  questionTypes[type]!.schema.safeParse(question).success;

describe("single-choice", () => {
  it("accepts one correct option", () => {
    expect(isValid("single-choice", single)).toBe(true);
  });

  it.each([
    ["one option", { ...single, content: { options: options.slice(0, 1) } }],
    ["blank option", { ...single, content: { options: [options[0], { id: "b", text: " " }] } }],
    [
      "repeated option text",
      { ...single, content: { options: [options[0], { id: "b", text: "Amazon S3" }] } },
    ],
    [
      "repeated option id",
      { ...single, content: { options: [options[0], { id: "a", text: "Amazon EFS" }] } },
    ],
    ["no correct option", { ...single, solution: { correct: [] } }],
    ["two correct options", { ...single, solution: { correct: ["a", "b"] } }],
    ["unknown correct option", { ...single, solution: { correct: ["z"] } }],
  ])("rejects %s", (_, question) => {
    expect(isValid("single-choice", question)).toBe(false);
  });
});

describe("multiple-choice", () => {
  it("accepts as many correct options as the learner must pick", () => {
    expect(isValid("multiple-choice", multiple)).toBe(true);
  });

  it.each([
    ["one correct option", { content: { options, pick: 1 }, solution: { correct: ["a"] } }],
    [
      "every option correct",
      { content: { options, pick: 3 }, solution: { correct: ["a", "b", "c"] } },
    ],
    ["repeated correct option", { ...multiple, solution: { correct: ["a", "a"] } }],
    ["unknown correct option", { ...multiple, solution: { correct: ["a", "z"] } }],
    ["fewer correct options than `pick`", { ...multiple, solution: { correct: ["a"] } }],
  ])("rejects %s", (_, question) => {
    expect(isValid("multiple-choice", question)).toBe(false);
  });
});

describe("what the learner sees and answers", () => {
  const { forLearner, answerSchema, answerForLearner, solutionForLearner, grade } =
    questionTypes["multiple-choice"]!;
  const content = {
    pick: 2,
    options: [
      { id: "a", text: "SSH" },
      { id: "b", text: "HTTPS" },
      { id: "c", text: "Telnet" },
    ],
  };
  const order = ["c", "a", "b"];

  it("numbers the options by position, hiding their original ids", () => {
    expect(forLearner(content, order)).toEqual({
      pick: 2,
      options: [
        { id: "1", text: "Telnet" },
        { id: "2", text: "SSH" },
        { id: "3", text: "HTTPS" },
      ],
    });
  });

  it("turns an answer into the original ids and back", () => {
    const saved = answerSchema(content, order).parse(["3", "2"]);
    expect(saved).toEqual(["a", "b"]);
    expect(answerForLearner(saved, order)).toEqual(["2", "3"]);
  });

  it.each([[["a"]], [["4"]], [["1", "1"]], [["1", "2", "3"]], [[]], ["1"]])("rejects %j", input => {
    expect(answerSchema(content, order).safeParse(input).success).toBe(false);
  });

  it("gives the solution with the same ids as the options", () => {
    expect(solutionForLearner({ correct: ["a", "b"] }, order)).toEqual({ correct: ["2", "3"] });
  });

  it("gives the point only with all the right options", () => {
    const solution = { correct: ["a", "b"] };
    expect(grade(solution, ["b", "a"])).toBe(1);
    expect(grade(solution, ["a"])).toBe(0);
    expect(grade(solution, ["a", "c"])).toBe(0);
  });
});

it("gives the text of the right options for a flashcard", () => {
  const { solutionTexts } = questionTypes["multiple-choice"]!;
  expect(solutionTexts(multiple.content, multiple.solution)).toEqual(["Amazon S3", "Amazon EBS"]);
});
