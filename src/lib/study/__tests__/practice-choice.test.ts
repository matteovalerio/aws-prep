import { describe, expect, it } from "vitest";
import {
  chosenTasks,
  countQuestions,
  offeredLengths,
  tasksToChoose,
  toggle,
  toPracticeRequest,
} from "../practice-choice";

// One question of "net" belongs to no task.
const domains = [
  { key: "net", questions: 13 },
  { key: "sec", questions: 8 },
];
const tasks = [
  { code: "1.1", domain: "net", questions: 5 },
  { code: "1.2", domain: "net", questions: 7 },
  { code: "2.1", domain: "sec", questions: 8 },
];

describe("free practice", () => {
  it("takes everything when nothing is chosen", () => {
    const nothing = { domains: [], tasks: [] };
    expect(countQuestions(nothing, domains, tasks)).toBe(21);
    expect(tasksToChoose(tasks, nothing)).toEqual(tasks);
  });

  it("takes whole domains, including the questions without a task", () => {
    expect(countQuestions({ domains: ["net"], tasks: [] }, domains, tasks)).toBe(13);
  });

  it("narrows the domains down to the chosen tasks", () => {
    const choice = { domains: ["net"], tasks: ["1.2"] };
    expect(countQuestions(choice, domains, tasks)).toBe(7);
    expect(toPracticeRequest("demo-01", choice, tasks, 5)).toEqual({
      kind: "practice",
      certificationId: "demo-01",
      domains: [],
      tasks: ["1.2"],
      length: 5,
    });
  });

  it("keeps whole the chosen domains where no task is chosen", () => {
    const choice = { domains: ["net", "sec"], tasks: ["1.2"] };
    expect(countQuestions(choice, domains, tasks)).toBe(15);
    expect(toPracticeRequest("demo-01", choice, tasks, 10)).toMatchObject({
      domains: [],
      tasks: ["1.2", "2.1"],
    });
    expect(chosenTasks(choice, tasks)).toEqual(["1.2"]);
  });

  it("forgets the tasks of a domain that is no longer chosen", () => {
    const choice = { domains: ["sec"], tasks: ["1.2"] };
    expect(countQuestions(choice, domains, tasks)).toBe(8);
    expect(toPracticeRequest("demo-01", choice, tasks, 8)).toMatchObject({
      domains: ["sec"],
      tasks: [],
    });
  });

  it("offers only the lengths that fit, then all the questions", () => {
    expect(offeredLengths(253)).toEqual([10, 20, 40, 253]);
    expect(offeredLengths(20)).toEqual([10, 20]);
    expect(offeredLengths(6)).toEqual([6]);
    expect(offeredLengths(1200)).toEqual([10, 20, 40, 1000]);
  });

  it("adds and removes a choice", () => {
    expect(toggle(["a"], "b")).toEqual(["a", "b"]);
    expect(toggle(["a", "b"], "a")).toEqual(["b"]);
  });
});
