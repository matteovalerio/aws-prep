import { z } from "zod";
import { certificationId } from "@/lib/certification-id";

export const rulesQuery = z.object({
  certificationId,
  /** Looked up in the rule and, once the learner knows it, in its question. */
  search: z.string().trim().max(100).default(""),
  domain: z.string().min(1).max(100).optional(),
});

export type RulesQuery = z.infer<typeof rulesQuery>;

/** A rule of thumb to remember, from the questions of the certification. */
export interface Rule {
  takeaway: string;
  domain: string;
  task: string | null;
}

interface RuleSource extends Rule {
  /** Null when finding the rule by its question would give a hint to answer it. */
  prompt: string | null;
}

/** The matching rules, in the order given. One shared by several questions comes once. */
export function findRules(
  questions: RuleSource[],
  { search, domain }: Pick<RulesQuery, "search" | "domain">,
): Rule[] {
  const term = search.toLowerCase();
  const rules = new Map<string, Rule>();
  for (const { prompt, ...rule } of questions) {
    if (domain !== undefined && rule.domain !== domain) continue;
    if (!`${rule.takeaway} ${prompt ?? ""}`.toLowerCase().includes(term)) continue;
    if (!rules.has(rule.takeaway)) rules.set(rule.takeaway, rule);
  }
  return [...rules.values()];
}

export interface RuleGroup {
  domain: string;
  /** Null for the rules outside the official tasks. */
  task: string | null;
  takeaways: string[];
}

/** The rules of each official task, in the order in which the tasks come up. */
export function groupRules(rules: Rule[]): RuleGroup[] {
  const groups = new Map<string, RuleGroup>();
  for (const { domain, task, takeaway } of rules) {
    const key = JSON.stringify([domain, task]);
    const group = groups.get(key) ?? { domain, task, takeaways: [] };
    group.takeaways.push(takeaway);
    groups.set(key, group);
  }
  return [...groups.values()];
}
