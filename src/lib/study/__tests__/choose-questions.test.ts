import { describe, expect, it } from "vitest";
import { type Candidate, chooseQuestions, splitByWeight } from "../choose-questions";
import type { StudyHistory } from "../history";
import type { SessionRequest } from "../session";

const certificationId = "demo-01";
const DOMAINS = [
  { key: "net", weight: 60 },
  { key: "sec", weight: 40 },
];

const candidate = (id: string, extra: Partial<Candidate> = {}): Candidate => ({
  id,
  domain: "net",
  task: null,
  concepts: [],
  isTrial: false,
  ...extra,
});

const many = (count: number, prefix: string, extra?: Partial<Candidate>): Candidate[] =>
  Array.from({ length: count }, (_, i) => candidate(`${prefix}${i}`, extra));

const missed = { seen: 1, correct: 0, lapses: 1, streak: 0 };
const known = { seen: 1, correct: 1, lapses: 0, streak: 1 };
const noHistory: StudyHistory = new Map();

const idsOf = (questions: Candidate[]): string[] => questions.map(q => q.id).sort();

describe("splitByWeight", () => {
  it.each([
    [[30, 26, 24, 20], 65, [19, 17, 16, 13]],
    [[60, 40], 10, [6, 4]],
    [[34, 33, 33], 10, [4, 3, 3]],
    [[50, 50], 1, [1, 0]],
  ])("splits by %j a total of %i", (weights, total, expected) => {
    const quotas = splitByWeight(
      weights.map((weight, i) => ({ key: String(i), weight })),
      total,
    );
    expect(quotas.reduce((sum, n) => sum + n, 0)).toBe(total);
    expect(quotas).toEqual(expected);
  });
});

describe("mock exam", () => {
  const exam = { kind: "exam", certificationId, length: 10 } as const;

  it("follows the weights of the domains", () => {
    const pool = [...many(20, "n"), ...many(20, "s", { domain: "sec" })];
    const set = chooseQuestions(exam, pool, DOMAINS, noHistory);
    expect(set.filter(q => q.domain === "net")).toHaveLength(6);
    expect(set.filter(q => q.domain === "sec")).toHaveLength(4);
    expect(new Set(idsOf(set)).size).toBe(10);
  });

  it("leaves the trial questions out", () => {
    const pool = [...many(6, "n"), ...many(9, "t", { isTrial: true })];
    expect(idsOf(chooseQuestions(exam, pool, DOMAINS, noHistory))).toEqual(idsOf(many(6, "n")));
  });

  it("is shorter, but keeps the weights, when a domain has too few questions", () => {
    const pool = [...many(20, "n"), ...many(1, "s", { domain: "sec" })];
    const set = chooseQuestions(exam, pool, DOMAINS, noHistory);
    expect(set.filter(q => q.domain === "net")).toHaveLength(6);
    expect(set).toHaveLength(7);
  });
});

describe("practice", () => {
  const practice: Extract<SessionRequest, { kind: "practice" }> = {
    kind: "practice",
    certificationId,
    domains: [],
    tasks: [],
    length: 2,
  };

  it("puts mistakes first, then what was never seen", () => {
    const pool = many(4, "n");
    const history: StudyHistory = new Map([
      ["n0", known],
      ["n1", missed],
      ["n2", known],
    ]);
    expect(idsOf(chooseQuestions(practice, pool, DOMAINS, history))).toEqual(["n1", "n3"]);
  });

  it("keeps to the chosen domains and tasks", () => {
    const pool = [
      candidate("a", { task: "1.1" }),
      candidate("b", { task: "1.2" }),
      candidate("c", { task: "1.1", domain: "sec" }),
      candidate("d"),
    ];
    const request = { ...practice, length: 10, domains: ["net"], tasks: ["1.1"] };
    expect(idsOf(chooseQuestions(request, pool, DOMAINS, noHistory))).toEqual(["a"]);
    const anyTask = { ...request, tasks: [] };
    expect(idsOf(chooseQuestions(anyTask, pool, DOMAINS, noHistory))).toEqual(["a", "b", "d"]);
  });
});

describe("coverage of a task", () => {
  const coverage = { kind: "coverage", certificationId, task: "1.1" } as const;
  const pool = [...many(20, "t", { task: "1.1" }), ...many(5, "other")];

  it("asks the questions missing to see 70% of the task, all new", () => {
    const history: StudyHistory = new Map(many(6, "t").map(q => [q.id, missed]));
    const set = chooseQuestions(coverage, pool, DOMAINS, history);
    expect(set).toHaveLength(8);
    expect(set.every(q => q.task === "1.1" && !history.has(q.id))).toBe(true);
  });

  it("still offers a short session once the task is covered", () => {
    const history: StudyHistory = new Map(many(20, "t").map(q => [q.id, known]));
    expect(chooseQuestions(coverage, pool, DOMAINS, history)).toHaveLength(5);
  });
});

it("a concept session has only questions of that concept", () => {
  const pool = [
    candidate("a", { concepts: ["cache"] }),
    candidate("b", { concepts: ["cache", "queues"], domain: "sec" }),
    candidate("c", { concepts: ["queues"] }),
  ];
  const request = { kind: "concept", certificationId, concept: "cache", length: 10 } as const;
  expect(idsOf(chooseQuestions(request, pool, DOMAINS, noHistory))).toEqual(["a", "b"]);
});

it("a review of mistakes has every question not yet mastered", () => {
  const history: StudyHistory = new Map([
    ["n0", missed],
    ["n1", known],
    ["n2", { seen: 2, correct: 1, lapses: 1, streak: 1 }],
    ["n3", { seen: 3, correct: 2, lapses: 1, streak: 2 }],
  ]);
  const request = { kind: "mistakes", certificationId } as const;
  expect(idsOf(chooseQuestions(request, many(6, "n"), DOMAINS, history))).toEqual(["n0", "n2"]);
});

it("the first session has 10 questions, weighted like the exam", () => {
  const pool = [...many(20, "n"), ...many(20, "s", { domain: "sec" })];
  const set = chooseQuestions({ kind: "intro", certificationId }, pool, DOMAINS, noHistory);
  expect(set.filter(q => q.domain === "net")).toHaveLength(6);
  expect(set).toHaveLength(10);
});
