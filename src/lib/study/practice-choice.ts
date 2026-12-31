import type { SessionRequest } from "./session";

/** Questions to practice one topic that crosses domains. */
export const CONCEPT_LENGTH = 12;

const LENGTHS = [10, 20, 40];

interface Domain {
  key: string;
  questions: number;
}

interface Task {
  code: string;
  domain: string;
  questions: number;
}

/** What the learner picks for free practice. Nothing chosen means everything. */
export interface PracticeChoice {
  domains: string[];
  /** They narrow the domains down. */
  tasks: string[];
}

/** The tasks of the chosen domains. */
export const tasksToChoose = <T extends Task>(tasks: T[], { domains }: PracticeChoice): T[] =>
  domains.length === 0 ? tasks : tasks.filter(t => domains.includes(t.domain));

/** Adds it, or removes it if it is there. */
export const toggle = (chosen: string[], item: string): string[] =>
  chosen.includes(item) ? chosen.filter(other => other !== item) : [...chosen, item];

/** Tasks chosen in a domain that is no longer chosen do not count. */
function resolveChoice(choice: PracticeChoice, tasks: Task[]): PracticeChoice {
  const codes = tasksToChoose(tasks, choice).map(t => t.code);
  const chosen = choice.tasks.filter(code => codes.includes(code));
  return chosen.length > 0
    ? { domains: [], tasks: chosen }
    : { domains: choice.domains, tasks: [] };
}

export function countQuestions(choice: PracticeChoice, domains: Domain[], tasks: Task[]): number {
  const resolved = resolveChoice(choice, tasks);
  const groups =
    resolved.tasks.length > 0
      ? tasks.filter(t => resolved.tasks.includes(t.code))
      : domains.filter(d => resolved.domains.length === 0 || resolved.domains.includes(d.key));
  return groups.reduce((sum, group) => sum + group.questions, 0);
}

/** The usual lengths that fit. The last one takes all the questions. */
export const offeredLengths = (available: number): number[] => [
  ...LENGTHS.filter(length => length < available),
  available,
];

export function toPracticeRequest(
  certificationId: string,
  choice: PracticeChoice,
  tasks: Task[],
  length: number,
): SessionRequest {
  return { kind: "practice", certificationId, ...resolveChoice(choice, tasks), length };
}
