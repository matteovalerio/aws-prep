import { useTranslations } from "next-intl";
import { COVERED_SHARE } from "@/lib/study/choose-questions";
import type { TaskProgress } from "@/lib/study/progress";
import type { TaskInfo } from "@/server/content/tasks";
import { Card } from "@/ui/Card";
import { ChartLegend } from "./ChartLegend";

const SEEN_COLOR = "bg-chart-1";
const CORRECT_COLOR = "bg-chart-4";

/** Two bars for each task. The numbers beside them say the same in words. */
export function TaskChart({
  tasks,
  domains,
}: {
  tasks: (TaskProgress & TaskInfo)[];
  domains: { key: string; label: string }[];
}) {
  const t = useTranslations("TaskChart");
  const groups = domains
    .map(domain => ({ ...domain, tasks: tasks.filter(task => task.domain === domain.key) }))
    .filter(group => group.tasks.length > 0);
  return (
    <Card title={t("title")}>
      <p className="text-compact text-ink-muted">{t("explanation", { share: COVERED_SHARE })}</p>
      <ChartLegend
        items={[
          { label: t("seen"), color: SEEN_COLOR },
          { label: t("correct"), color: CORRECT_COLOR },
        ]}
      />
      {groups.map(group => (
        <section key={group.key} aria-label={group.label}>
          <h3 className="mb-2 font-sans text-caption font-semibold text-ink-muted">
            {group.label}
          </h3>
          <ul className="flex flex-col gap-3 sm:gap-2">
            {group.tasks.map(task => (
              <TaskBars key={task.code} task={task} />
            ))}
          </ul>
        </section>
      ))}
    </Card>
  );
}

function TaskBars({ task }: { task: TaskProgress & TaskInfo }) {
  const t = useTranslations("TaskChart");
  const { code, label, seen, questions, percent, covered } = task;
  const seenShare = questions === 0 ? 0 : seen / questions;
  const correctShare = (percent ?? 0) / 100;
  return (
    <li className="grid grid-cols-[1fr_7rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[13.75rem_1fr_7rem]">
      <span className="col-span-2 text-small sm:col-span-1">
        <strong className="font-semibold">{code}</strong> {label}
      </span>
      <span
        aria-hidden="true"
        className="relative flex flex-col gap-0.5 border-l border-chart-axis py-1"
      >
        <Bar color={SEEN_COLOR} share={seenShare} />
        <Bar color={CORRECT_COLOR} share={correctShare} />
        <span
          className="absolute inset-y-0 border-l-2 border-dashed border-chart-axis"
          style={{ left: `${COVERED_SHARE * 100}%` }}
        />
      </span>
      <span className="text-caption whitespace-nowrap text-ink-soft">
        <span aria-hidden="true">
          {t("percent", { share: seenShare })} ·{" "}
          {percent === null ? "—" : t("percent", { share: correctShare })}
          {covered && <span className="font-semibold text-on-success-soft"> ✓</span>}
        </span>
        <span className="sr-only">
          {seen === 0 && t("notStarted")}
          {seen > 0 && percent === null && t("pending")}
          {percent !== null && t("spoken", { seen: seenShare, correct: correctShare })}
          {covered && ` ${t("covered")}`}
        </span>
      </span>
    </li>
  );
}

function Bar({ color, share }: { color: string; share: number }) {
  return <span className={`h-2 rounded-r-sm ${color}`} style={{ width: `${share * 100}%` }} />;
}
