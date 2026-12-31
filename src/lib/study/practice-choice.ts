import { MAX_LENGTH, type SessionRequest } from "./session";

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
  /** They narrow down the domain they belong to. */
  tasks: string[];
}

/** The tasks of the chosen domains. */
export const tasksToChoose = <T extends Task>(tasks: T[], { domains }: PracticeChoice): T[] =>
  domains.length === 0 ? tasks : tasks.filter(t => domains.includes(t.domain));

/** Adds it, or removes it if it is there. */
export const toggle = (chosen: string[], item: string): string[] =>
  chosen.includes(item) ? chosen.filter(other => other !== item) : [...chosen, item];

/** The chosen tasks that count: not those of a domain that is no longer chosen. */
export function chosenTasks(choice: PracticeChoice, tasks: Task[]): string[] {
  const codes = tasksToChoose(tasks, choice).map(t => t.code);
  return choice.tasks.filter(code => codes.includes(code));
}

/** The server takes the questions that match both the domains and the tasks. So once a task
    is chosen, the domains left whole become the list of their tasks. */
function resolveChoice(choice: PracticeChoice, tasks: Task[]): PracticeChoice {
  const chosen = chosenTasks(choice, tasks);
  if (chosen.length === 0) return { domains: choice.domains, tasks: [] };

  const narrowed = tasks.filter(t => chosen.includes(t.code)).map(t => t.domain);
  const whole = choice.domains.filter(key => !narrowed.includes(key));
  return {
    domains: [],
    tasks: tasks.filter(t => chosen.includes(t.code) || whole.includes(t.domain)).map(t => t.code),
  };
}

export function countQuestions(choice: PracticeChoice, domains: Domain[], tasks: Task[]): number {
  const resolved = resolveChoice(choice, tasks);
  const groups =
    resolved.tasks.length > 0
      ? tasks.filter(t => resolved.tasks.includes(t.code))
      : domains.filter(d => resolved.domains.length === 0 || resolved.domains.includes(d.key));
  return groups.reduce((sum, group) => sum + group.questions, 0);
}

/** The usual lengths that fit. The last one takes all the questions a session can have. */
export function offeredLengths(available: number): number[] {
  const longest = Math.min(available, MAX_LENGTH);
  return [...LENGTHS.filter(length => length < longest), longest];
}

export function toPracticeRequest(
  certificationId: string,
  choice: PracticeChoice,
  tasks: Task[],
  length: number,
): SessionRequest {
  return { kind: "practice", certificationId, ...resolveChoice(choice, tasks), length };
}
