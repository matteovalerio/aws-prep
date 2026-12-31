import { useTranslations } from "next-intl";
import { currentForm, type StudyPlan } from "@/lib/study/plan";
import { READINESS_GOAL, type StudyProgress } from "@/lib/study/progress";
import type { SessionSummary } from "@/lib/study/results";

/** The four numbers that say how it is going. */
export function Summary({
  progress: { readiness, seen, questions, tasks, plan },
  sessions,
}: {
  progress: StudyProgress;
  sessions: SessionSummary[];
}) {
  const t = useTranslations("Summary");
  const recent = currentForm(sessions);
  return (
    <section aria-label={t("title")}>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Figure
          name={t("readiness")}
          value={t("outOf100", { readiness })}
          note={t("goal", { goal: READINESS_GOAL })}
        />
        <Figure
          name={t("correct")}
          value={recent === null ? "—" : t("percent", { share: recent / 100 })}
          note={recent === null ? t("pending") : t("lastSessions")}
        />
        <Figure
          name={t("seen")}
          value={t("ratio", { seen, questions })}
          note={
            plan && plan.newPerDay > 0
              ? t("newPerDay", { count: plan.newPerDay })
              : t(seen === questions ? "allSeen" : "atLeastOnce")
          }
        />
        <Pace plan={plan} hasTasks={tasks.length > 0} />
      </dl>
    </section>
  );
}

function Pace({ plan, hasTasks }: { plan: StudyPlan | null; hasTasks: boolean }) {
  const t = useTranslations("Summary");
  if (!hasTasks) return <Figure name={t("pace")} value="—" note={t("noTasks")} />;
  if (!plan || plan.daysLeft < 0) {
    return <Figure name={t("pace")} value="—" note={t(plan ? "examPassed" : "noExamDate")} />;
  }
  const { tasksCovered, tasksExpected } = plan;
  const isOnTime = tasksCovered >= tasksExpected;
  return (
    <Figure
      name={t("pace")}
      value={t(isOnTime ? "onTime" : "late")}
      color={isOnTime ? "text-on-success-soft" : "text-on-warning-soft"}
      note={t("tasks", { covered: tasksCovered, expected: tasksExpected })}
    />
  );
}

function Figure({
  name,
  value,
  note,
  color = "text-ink",
}: {
  name: string;
  value: string;
  note: string;
  color?: string;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <dt className="text-small text-ink-soft">{name}</dt>
      <dd>
        <span className={`mt-1 block font-display text-title font-semibold ${color}`}>{value}</span>
        <span className="text-small text-ink-muted">{note}</span>
      </dd>
    </div>
  );
}
