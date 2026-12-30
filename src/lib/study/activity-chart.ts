import type { DayActivity } from "./progress";

/** Days shown, among those with at least one answer. */
const DAYS = 10;

/** More colours than this are hard to tell apart. */
export const CHART_COLORS = 4;

export interface ActivityChart {
  /** Domains with their own colour. */
  domains: string[];
  /** Whether the domains left without a colour are shown together as "rest". */
  hasRest: boolean;
  /** Of the busiest day. */
  highest: number;
  days: { day: string; total: number; counts: number[]; rest: number }[];
}

/** `domains` are all those of the certification, so that each one keeps its colour. */
export function activityChart(activity: DayActivity[], domains: string[]): ActivityChart {
  const own = domains.slice(0, CHART_COLORS);
  const days = activity.slice(-DAYS).map(({ day, total, domains: answers }) => {
    const counts = own.map(key => answers[key] ?? 0);
    return { day, total, counts, rest: total - counts.reduce((sum, n) => sum + n, 0) };
  });
  return {
    domains: own,
    hasRest: days.some(({ rest }) => rest > 0),
    highest: Math.max(0, ...days.map(({ total }) => total)),
    days,
  };
}
