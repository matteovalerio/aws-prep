import { COVERED_SHARE } from "./choose-questions";
import { dayIn } from "./days";
import { countDue, type DeckCard } from "./flashcards";
import { isMistake, type StudyHistory, toHistory } from "./history";
import { type ExamDay, planStudy, type StudyPlan } from "./plan";
import { type StudyAnswer, summarizeSessions } from "./results";
import { type Tally, tally, toPercent } from "./score";

/** Share of right answers a covered task needs, besides `COVERED_SHARE`. */
export const COVERED_ACCURACY = 0.75;
/** Readiness to aim for before the exam. */
export const READINESS_GOAL = 80;
/** Fewer answers than this say nothing about a domain or a concept. */
const MIN_ANSWERS = 3;
const WEAK_CONCEPTS = 6;

/** Accuracy counts in full once the answers are this share of the questions of a domain. */
const FULL_CREDIT_SHARE = 0.8;
/** What it counts with hardly any answers. */
const MIN_CREDIT = 0.55;

export interface ProgressInput {
  domains: { key: string; weight: number }[];
  tasks: string[];
  /** The published ones. */
  questions: { id: string; domain: string; task: string | null; concepts: string[] }[];
  /** From the oldest to the latest. */
  answers: StudyAnswer[];
  exam: ExamDay | null;
  deck: DeckCard[];
  timeZone: string;
  now: Date;
}

/** How the learner did on a group of questions. */
interface GroupProgress {
  questions: number;
  /** Different questions answered at least once. */
  seen: number;
  /** Answers with a score, repeated ones included. */
  answers: number;
  correct: number;
  /** Null without any answer. */
  percent: number | null;
}

export interface TaskProgress extends GroupProgress {
  code: string;
  covered: boolean;
}

export interface DayActivity extends Tally {
  /** "2027-01-21" */
  day: string;
  /** Answers by domain. */
  domains: Record<string, number>;
}

export interface StudyProgress extends GroupProgress {
  /** 0-100: right answers and questions seen, weighted by domain. */
  readiness: number;
  mistakes: number;
  /** Flashcards to review now, new ones included. */
  dueCards: number;
  domains: (GroupProgress & { key: string })[];
  weakestDomain: string | null;
  tasks: TaskProgress[];
  /** From the weakest. Only those with enough answers. */
  weakestConcepts: (GroupProgress & { id: string })[];
  today: Tally & { sessions: number; tasks: (Tally & { code: string })[] };
  /** Days with at least one answer, from the oldest. */
  days: DayActivity[];
  /** Null without an exam date. */
  plan: StudyPlan | null;
}

export function computeProgress(input: ProgressInput): StudyProgress {
  const { questions, answers, exam, timeZone, now } = input;
  const history = toHistory(answers);
  const overall = groupProgress(questions, history);
  const domains = input.domains.map(({ key }) => ({
    key,
    ...groupProgress(
      questions.filter(q => q.domain === key),
      history,
    ),
  }));
  const tasks = input.tasks.map(code => {
    const group = groupProgress(
      questions.filter(q => q.task === code),
      history,
    );
    return { code, ...group, covered: isCovered(group) };
  });
  const sessions = summarizeSessions(answers);

  return {
    ...overall,
    readiness: readiness(input.domains, domains),
    mistakes: questions.filter(q => isMistake(history.get(q.id))).length,
    dueCards: countDue(input.deck, now),
    domains,
    weakestDomain: byAccuracy(domains)[0]?.key ?? null,
    tasks,
    weakestConcepts: weakestConcepts(questions, history),
    today: todayActivity(answers, timeZone, now),
    days: activityByDay(answers, timeZone),
    plan:
      exam &&
      planStudy({
        exam,
        tasks,
        unseen: overall.questions - overall.seen,
        answers,
        sessions,
        timeZone,
        now,
      }),
  };
}

function groupProgress(questions: { id: string }[], history: StudyHistory): GroupProgress {
  const records = questions.flatMap(q => history.get(q.id) ?? []);
  const correct = records.reduce((sum, r) => sum + r.correct, 0);
  const answers = correct + records.reduce((sum, r) => sum + r.lapses, 0);
  return {
    questions: questions.length,
    seen: records.length,
    answers,
    correct,
    percent: toPercent(correct, answers),
  };
}

const accuracy = ({ correct, answers }: GroupProgress): number =>
  answers === 0 ? 0 : correct / answers;

const isCovered = (group: GroupProgress): boolean =>
  group.questions > 0 &&
  group.seen / group.questions >= COVERED_SHARE &&
  accuracy(group) >= COVERED_ACCURACY;

/** From the weakest, without the groups that have too few answers. */
const byAccuracy = <G extends GroupProgress>(groups: G[]): G[] =>
  groups.filter(g => g.answers >= MIN_ANSWERS).sort((a, b) => accuracy(a) - accuracy(b));

function readiness(
  weights: { key: string; weight: number }[],
  domains: (GroupProgress & { key: string })[],
): number {
  const groups = new Map(domains.map(d => [d.key, d]));
  const points = weights.map(({ key, weight }) => {
    const group = groups.get(key)!;
    if (group.questions === 0) return 0;
    const practised = Math.min(group.answers / (group.questions * FULL_CREDIT_SHARE), 1);
    return weight * accuracy(group) * (MIN_CREDIT + (1 - MIN_CREDIT) * practised);
  });
  return Math.round(points.reduce((sum, p) => sum + p, 0));
}

function weakestConcepts(questions: ProgressInput["questions"], history: StudyHistory) {
  const ids = [...new Set(questions.flatMap(q => q.concepts))];
  const concepts = ids.map(id => ({
    id,
    ...groupProgress(
      questions.filter(q => q.concepts.includes(id)),
      history,
    ),
  }));
  return byAccuracy(concepts).slice(0, WEAK_CONCEPTS);
}

function todayActivity(answers: StudyAnswer[], timeZone: string, now: Date) {
  const dayOf = dayIn(timeZone);
  const today = dayOf(now);
  const given = answers.filter(a => dayOf(a.answeredAt) === today);
  const byTask = Map.groupBy(given, a => a.task);
  return {
    ...tally(given),
    sessions: new Set(answers.filter(a => dayOf(a.endedAt) === today).map(a => a.sessionId)).size,
    tasks: [...byTask]
      .flatMap(([code, ofTask]) => (code === null ? [] : [{ code, ...tally(ofTask) }]))
      .sort((a, b) => b.total - a.total),
  };
}

function activityByDay(answers: StudyAnswer[], timeZone: string): DayActivity[] {
  const dayOf = dayIn(timeZone);
  return [...Map.groupBy(answers, a => dayOf(a.answeredAt))].map(([day, given]) => ({
    day,
    ...tally(given),
    domains: countBy(given.map(a => a.domain)),
  }));
}

function countBy(keys: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const key of keys) counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}
