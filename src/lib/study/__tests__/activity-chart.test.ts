import { expect, it } from "vitest";
import { activityChart } from "../activity-chart";
import type { DayActivity } from "../progress";

const activity = (day: number, domains: Record<string, number>): DayActivity => ({
  day: `2027-01-${String(day).padStart(2, "0")}`,
  total: Object.values(domains).reduce((sum, n) => sum + n, 0),
  correct: 0,
  pending: 0,
  percent: null,
  domains,
});

it("splits each day by domain, in the order of the exam", () => {
  const chart = activityChart([activity(1, { b: 2 }), activity(2, { b: 1, a: 4 })], ["a", "b"]);
  expect(chart).toMatchObject({ domains: ["a", "b"], hasRest: false, highest: 5 });
  expect(chart.days.map(d => d.counts)).toEqual([
    [0, 2],
    [4, 1],
  ]);
});

it("puts together the domains that have no colour of their own", () => {
  const chart = activityChart([activity(1, { a: 1, e: 2, f: 3 })], ["a", "b", "c", "d", "e", "f"]);
  expect(chart).toMatchObject({ domains: ["a", "b", "c", "d"], hasRest: true });
  expect(chart.days[0]).toMatchObject({ counts: [1, 0, 0, 0], rest: 5, total: 6 });
});

it("keeps the latest days", () => {
  const month = Array.from({ length: 30 }, (_, i) => activity(i + 1, { a: 1 }));
  const { days } = activityChart(month, ["a"]);
  expect([days.length, days[0].day, days.at(-1)?.day]).toEqual([10, "2027-01-21", "2027-01-30"]);
});

it("is empty without answers", () => {
  expect(activityChart([], ["a"])).toMatchObject({ days: [], highest: 0 });
});
