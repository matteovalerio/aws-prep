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
  questionTypes[type]!.safeParse(question).success;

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
