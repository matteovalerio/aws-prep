import { describe, expect, it } from "vitest";
import { parseCertificationFile } from "..";
import type { CertificationFileInput } from "../schema";
import { demoFile } from "./demo-file";

const [q1, q2] = demoFile.questions;

const problemsOf = (change: Partial<CertificationFileInput> | Record<string, unknown>) =>
  parseCertificationFile({ ...demoFile, ...change }).problems;

const problemsOfQuestion = (change: Record<string, unknown>) =>
  problemsOf({ questions: [{ ...q1, ...change }, q2] });

describe("parseCertificationFile", () => {
  it("accepts a valid file and fills in the defaults", () => {
    const { file, problems } = parseCertificationFile(demoFile);

    expect(problems).toBeUndefined();
    expect(file?.questions[1]).toMatchObject({
      status: "published",
      trial: false,
      concepts: [],
      translations: {},
    });
  });

  it("lists every problem, naming items by id", () => {
    const problems = problemsOf({
      passMark: 0,
      questions: [
        { ...q1, level: 4 },
        { ...q2, prompt: " " },
      ],
    });

    expect(problems).toEqual([
      expect.stringMatching(/^passMark: /),
      expect.stringMatching(/^questions\[q1\]\.level: /),
      "questions[q2].prompt: must not be empty",
    ]);
  });

  it.each([null, [], "text"])("rejects %j", input => {
    expect(parseCertificationFile(input).problems).toHaveLength(1);
  });

  it.each([
    ["an unknown field", { passmark: 70 }, 'Unrecognized key: "passmark"'],
    ["a missing field", { vendor: undefined }, "vendor: is missing"],
    [
      "a malformed translation language",
      { translations: { "en-us": { name: "Demo", scoringNote: "Note", facts: "Facts" } } },
      /^translations\.en-us: must be under a language tag/,
    ],
    ["an id that is not a slug", { id: "Demo 01" }, /^id: must have only/],
    ["a malformed language", { locale: "en_US" }, /^locale: must be a language tag/],
    [
      "weights that do not sum to 100",
      { domains: [{ ...demoFile.domains[0], weight: 50 }, demoFile.domains[1]] },
      "domains: domain weights sum to 90, expected 100",
    ],
    [
      "a domain without visible questions",
      { questions: [q1, { ...q2, status: "retired" }] },
      'domains: domain "sec" has no questions',
    ],
    [
      "a repeated flashcard",
      { flashcards: [demoFile.flashcards[0], demoFile.flashcards[0]] },
      "flashcards[c0]: appears more than once",
    ],
    [
      "a task of an unknown domain",
      { tasks: [...demoFile.tasks, { code: "X", domain: "ops", label: "X" }] },
      'tasks[X].domain: unknown domain "ops"',
    ],
    [
      "a translation into the exam language",
      { translations: { en: { name: "Demo", scoringNote: "Note", facts: "Facts" } } },
      "translations.en: is the language of the exam",
    ],
  ])("rejects %s", (_, change, problem) => {
    const expected = typeof problem === "string" ? problem : expect.stringMatching(problem);
    expect(problemsOf(change)).toEqual([expected]);
  });
});

describe("questions", () => {
  it.each([
    ["repeated id", { id: "q2" }, "questions[q2]: appears more than once"],
    ["id with a colon", { id: "q:1" }, /must not be empty or contain/],
    ["unknown domain", { domain: "ops", task: undefined }, 'unknown domain "ops"'],
    ["unknown task", { task: "N-X" }, 'unknown task "N-X"'],
    ["task of another domain", { domain: "sec" }, 'task "N-R" is not in domain "sec"'],
    ["unknown concept", { concepts: ["dns"] }, 'unknown concept "dns"'],
    ["no options", { content: {} }, "content.options: is missing"],
    ["unknown type", { type: "essay" }, "must be one of: single-choice, multiple-choice"],
    ["type named like an object method", { type: "toString" }, "must be one of"],
    [
      "unknown correct option",
      { solution: { correct: ["z"] } },
      "solution.correct: unknown option",
    ],
  ])("rejects %s", (_, change, problem) => {
    const expected =
      typeof problem === "string"
        ? expect.stringContaining(problem)
        : expect.stringMatching(problem);
    expect(problemsOfQuestion(change)).toContainEqual(expected);
  });

  it("rejects an option that says it is the correct one", () => {
    const [first, second] = q1.content.options;
    const content = { options: [{ ...first, correct: true }, second] };

    expect(problemsOfQuestion({ content })).toEqual([
      'questions[q1].content.options[a]: Unrecognized key: "correct"',
    ]);
  });
});

describe("question translations", () => {
  const texts = { explanation: "Spiegazione", takeaway: "Regola" };
  const translated = (options: { id: string; text: string }[]) => ({
    translations: { it: { ...texts, prompt: "Quale livello?", content: { options } } },
  });

  it("accepts the whole question", () => {
    const options = [
      { id: "a", text: "Rete" },
      { id: "b", text: "Trasporto" },
    ];
    expect(problemsOfQuestion(translated(options))).toBeUndefined();
  });

  it.each([
    [
      "other ids",
      [
        { id: "a", text: "Rete" },
        { id: "x", text: "Trasporto" },
      ],
      "may differ",
    ],
    ["a missing option", [{ id: "a", text: "Rete" }], "may differ"],
    [
      "a blank option",
      [
        { id: "a", text: "Rete" },
        { id: "b", text: " " },
      ],
      "options[b].text",
    ],
  ])("rejects %s", (_, options, problem) => {
    expect(problemsOfQuestion(translated(options))).toEqual([expect.stringContaining(problem)]);
  });

  it("rejects a prompt without its options", () => {
    const translations = { it: { ...texts, prompt: "Quale livello?" } };
    expect(problemsOfQuestion({ translations })).toEqual([
      "questions[q1].translations.it: prompt and content must be translated together",
    ]);
  });
});
