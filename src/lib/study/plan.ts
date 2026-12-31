import { trend } from "@/lib/plan";
import { DAY_MS } from "@/lib/utils";
import { dayIn, daysBetween } from "./days";
import type { SessionSummary, StudyAnswer } from "./results";

/** From the first to the last. Each applies while at least `from` days remain. */
export const PHASES = [
  { id: "coverage", from: 25 },
  { id: "mocks", from: 11 },
  { id: "consolidation", from: 0 },
] as const;

const COVERAGE_ENDS = PHASES[0].from;
/** Days before the exam by which every question should have been seen. */
const REVIEW_DAYS = 10;
const RATE_DAYS = 14;
/** Percentage points a day. Less than this is noise. */
const MIN_IMPROVEMENT = 0.15;

/* A straight line through a few sessions says little about a distant day, so the
   projection is offered only near the exam and its change is limited. */
const PROJECTION_DAYS = 21;
const MAX_TREND_DAYS = 14;
const MAX_TREND_POINTS = 8;

export interface ExamDay {
  /** "2027-01-21" */
  day: string;
  setAt: Date;
}

export interface StudyPlan {
  /** "2027-01-21" */
  examDay: string;
  /** Negative once the exam day has passed. */
  daysLeft: number;
  phase: (typeof PHASES)[number]["id"];
  tasksCovered: number;
  /** Tasks to have covered by today to be on time. */
  tasksExpected: number;
  /** New questions a day needed to see them all before the final review. */
  newPerDay: number;
  /** Answers a day over the last two weeks. */
  answersPerDay: number;
  /** Mean of the last three sessions. */
  currentPercent: number | null;
  /** Expected on the exam day. Null when it is too far away to say. */
  projectedPercent: number | null;
  /** Null without enough sessions to tell. */
  isImproving: boolean | null;
  daysSinceMockExam: number | null;
}

interface PlanInput {
  exam: ExamDay;
  tasks: { covered: boolean }[];
  unseen: number;
  answers: StudyAnswer[];
  /** From the latest to the oldest. */
  sessions: SessionSummary[];
  timeZone: string;
  now: Date;
}

export function planStudy(input: PlanInput): StudyPlan {
  const { exam, tasks, unseen, answers, sessions, timeZone, now } = input;
  const dayOf = dayIn(timeZone);
  const today = dayOf(now);
  const daysLeft = daysBetween(today, exam.day);
  const slope = trendOf(sessions);
  const currentPercent = currentForm(sessions);
  const lastMock = sessions.find(s => s.kind === "exam");

  return {
    examDay: exam.day,
    daysLeft,
    phase: (PHASES.find(p => daysLeft >= p.from) ?? PHASES[PHASES.length - 1]).id,
    tasksCovered: tasks.filter(t => t.covered).length,
    tasksExpected: Math.round(
      tasks.length * coverageDue(daysBetween(dayOf(exam.setAt), today), daysLeft),
    ),
    newPerDay: daysLeft > 0 ? Math.ceil(unseen / Math.max(1, daysLeft - REVIEW_DAYS)) : 0,
    answersPerDay: recentRate(answers, now),
    currentPercent,
    projectedPercent: project(currentPercent, slope, daysLeft),
    isImproving: slope === null ? null : slope > MIN_IMPROVEMENT,
    daysSinceMockExam: lastMock ? daysBetween(dayOf(lastMock.endedAt), today) : null,
  };
}

/** Share of the tasks to have covered by now, growing evenly from the day the exam date
    was chosen to the end of the coverage phase. */
function coverageDue(daysSinceStart: number, daysLeft: number): number {
  const daysToGo = daysLeft - COVERAGE_ENDS;
  return daysToGo <= 0 ? 1 : daysSinceStart / (daysSinceStart + daysToGo);
}

function recentRate(answers: StudyAnswer[], now: Date): number {
  const ages = answers
    .map(a => (now.getTime() - a.answeredAt.getTime()) / DAY_MS)
    .filter(age => age < RATE_DAYS);
  if (ages.length === 0) return 0;
  const oldest = ages.reduce((a, b) => Math.max(a, b));
  return ages.length / Math.max(1, oldest);
}

/** Mean of the last three sessions. They come from the latest to the oldest. */
export function currentForm(sessions: SessionSummary[]): number | null {
  const latest = sessions
    .map(s => s.percent)
    .filter(percent => percent !== null)
    .slice(0, 3);
  if (latest.length === 0) return null;
  return Math.round(latest.reduce((sum, percent) => sum + percent, 0) / latest.length);
}

/** Percentage points gained a day. */
function trendOf(sessions: SessionSummary[]): number | null {
  const points = sessions.flatMap(s =>
    s.percent === null ? [] : [{ t: s.endedAt.getTime(), pct: s.percent }],
  );
  return trend(points)?.slope ?? null;
}

function project(current: number | null, slope: number | null, daysLeft: number): number | null {
  if (current === null || daysLeft < 0 || daysLeft > PROJECTION_DAYS) return null;
  const change = (slope ?? 0) * Math.min(daysLeft, MAX_TREND_DAYS);
  const limited = Math.min(MAX_TREND_POINTS, Math.max(-MAX_TREND_POINTS, change));
  return Math.round(Math.min(100, Math.max(0, current + limited)));
}
