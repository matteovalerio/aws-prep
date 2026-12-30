import { expect, it } from "vitest";
import { findRules, groupRules } from "../rules";

const questions = [
  { takeaway: "Decouple with SQS.", domain: "net", task: "1.1", prompt: "A queue" },
  { takeaway: "Decouple with SQS.", domain: "sec", task: "2.1", prompt: "Another queue" },
  { takeaway: "Encrypt with KMS.", domain: "sec", task: null, prompt: "Keys at rest" },
];
const find = (search: string, domain?: string) =>
  findRules(questions, { search, domain }).map(r => [r.takeaway, r.domain]);

it("shows a rule shared by several questions once", () => {
  expect(find("")).toEqual([
    ["Decouple with SQS.", "net"],
    ["Encrypt with KMS.", "sec"],
  ]);
});

it("searches rules and prompts, whatever the case", () => {
  expect(find("kms")).toEqual([["Encrypt with KMS.", "sec"]]);
  expect(find("KEYS AT")).toEqual([["Encrypt with KMS.", "sec"]]);
  expect(find("dynamodb")).toEqual([]);
});

it("does not search a prompt the learner may still have to answer", () => {
  const [, , hidden] = questions;
  const search = (term: string) => findRules([{ ...hidden, prompt: null }], { search: term });
  expect(search("keys at")).toEqual([]);
  expect(search("null")).toEqual([]);
  expect(search("kms")).toHaveLength(1);
});

it("keeps to one domain, even for a shared rule", () => {
  expect(find("sqs", "sec")).toEqual([["Decouple with SQS.", "sec"]]);
});

it("never returns the prompt", () => {
  expect(JSON.stringify(findRules(questions, { search: "" }))).not.toContain("queue");
});

it("groups the rules by task, keeping the order", () => {
  const rule = (takeaway: string, domain: string, task: string | null) => ({
    takeaway,
    domain,
    task,
  });
  const rules = [
    rule("a", "net", "1.1"),
    rule("b", "net", null),
    rule("c", "net", "1.1"),
    rule("d", "sec", null),
  ];
  expect(groupRules(rules)).toEqual([
    { domain: "net", task: "1.1", takeaways: ["a", "c"] },
    { domain: "net", task: null, takeaways: ["b"] },
    { domain: "sec", task: null, takeaways: ["d"] },
  ]);
});
