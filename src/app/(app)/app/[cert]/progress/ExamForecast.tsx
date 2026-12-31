import { useTranslations } from "next-intl";
import type { StudyPlan } from "@/lib/study/plan";
import { Card } from "@/ui/Card";

/** Only in the last weeks: further from the exam a projection says little. */
export function ExamForecast({ plan, passMark }: { plan: StudyPlan; passMark: number }) {
  const t = useTranslations("ExamForecast");
  const { projectedPercent, daysLeft, isImproving } = plan;
  if (projectedPercent === null) return null;
  const isLow = projectedPercent < passMark;
  return (
    <Card title={t("title")}>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <strong
          className={`font-display text-figure ${isLow ? "text-on-warning-soft" : "text-on-success-soft"}`}
        >
          {t("percent", { share: projectedPercent / 100 })}
        </strong>
        <span className="text-ink-soft">
          {t("basis", { days: daysLeft })} {isImproving && t("improving")}
        </span>
      </p>
      {isLow && daysLeft > 0 && (
        <p className="rounded-panel border border-warning-line-soft bg-warning-soft px-4 py-3 text-on-warning-soft">
          {t("low", { share: passMark / 100 })}
        </p>
      )}
      <p className="text-small text-ink-muted">{t("caution")}</p>
    </Card>
  );
}
