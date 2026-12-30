import { useFormatter, useTranslations } from "next-intl";
import { type ActivityChart as Chart, activityChart } from "@/lib/study/activity-chart";
import type { DayActivity } from "@/lib/study/progress";
import { Card } from "@/ui/Card";
import { ChartLegend, type LegendItem } from "./ChartLegend";

/** In the order that keeps neighbours easy to tell apart, also for colour-blind people. */
const COLORS = ["bg-chart-1", "bg-chart-4", "bg-chart-2", "bg-chart-3"];
const REST_COLOR = "bg-chart-rest";

/** Answers of the latest days, stacked by domain, with a table of the same numbers. */
export function ActivityChart({
  activity,
  domains,
}: {
  activity: DayActivity[];
  domains: { key: string; label: string }[];
}) {
  const t = useTranslations("ActivityChart");
  const chart = activityChart(
    activity,
    domains.map(domain => domain.key),
  );
  const series: LegendItem[] = chart.domains.map((key, index) => ({
    label: domains.find(domain => domain.key === key)?.label ?? key,
    color: COLORS[index],
  }));
  if (chart.hasRest) series.push({ label: t("rest"), color: REST_COLOR });

  return (
    <Card title={t("title")}>
      <p className="text-compact text-ink-muted">{t("explanation")}</p>
      <ChartLegend items={series} />
      <Columns chart={chart} series={series} />
      <details>
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-link">
          {t("asTable")}
        </summary>
        <ActivityTable chart={chart} series={series} />
      </details>
    </Card>
  );
}

/** From the first domain, at the bottom, to the rest. */
const segmentsOf = ({ counts, rest }: Chart["days"][number], series: LegendItem[]) =>
  series.map((item, index) => ({ ...item, count: counts[index] ?? rest }));

function Columns({ chart, series }: { chart: Chart; series: LegendItem[] }) {
  const formatDay = useDayFormat();
  return (
    <div aria-hidden="true" className="flex">
      {chart.days.map(day => (
        <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center">
          <div className="flex h-48 w-full flex-col items-center justify-end border-b border-chart-axis">
            <span className="text-caption font-semibold">{day.total}</span>
            <div
              className="flex w-10 max-w-[80%] flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm"
              style={{ height: `${(day.total / chart.highest) * 85}%` }}
            >
              {segmentsOf(day, series)
                .filter(({ count }) => count > 0)
                .map(({ label, color, count }) => (
                  <div
                    key={label}
                    title={`${label}: ${count}`}
                    className={`min-h-0.5 basis-0 ${color}`}
                    style={{ flexGrow: count }}
                  />
                ))}
            </div>
          </div>
          <span className="pt-1.5 text-center text-micro text-ink-muted sm:text-caption">
            {formatDay(day.day)}
          </span>
        </div>
      ))}
    </div>
  );
}

function ActivityTable({ chart, series }: { chart: Chart; series: LegendItem[] }) {
  const t = useTranslations("ActivityChart");
  const formatDay = useDayFormat();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-small">
        <caption className="sr-only">{t("title")}</caption>
        <thead>
          <tr className="border-b border-line text-ink-muted">
            <th scope="col" className="py-2 pr-4 text-left">
              {t("day")}
            </th>
            {series.map(({ label }) => (
              <th key={label} scope="col" className="px-2 py-2 text-right">
                {label}
              </th>
            ))}
            <th scope="col" className="py-2 pl-2 text-right">
              {t("total")}
            </th>
          </tr>
        </thead>
        <tbody>
          {chart.days.map(day => (
            <tr key={day.day} className="border-b border-line">
              <th scope="row" className="py-2 pr-4 text-left font-medium whitespace-nowrap">
                {formatDay(day.day)}
              </th>
              {segmentsOf(day, series).map(({ label, count }) => (
                <td key={label} className="px-2 py-2 text-right tabular-nums">
                  {count}
                </td>
              ))}
              <td className="py-2 pl-2 text-right font-semibold tabular-nums">{day.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The day is already that of the learner's time zone: it must not move again. */
function useDayFormat() {
  const format = useFormatter();
  return (day: string) =>
    format.dateTime(new Date(day), { day: "numeric", month: "short", timeZone: "UTC" });
}
