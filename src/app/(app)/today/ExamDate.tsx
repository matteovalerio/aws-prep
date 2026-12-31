import { useTranslations } from "next-intl";
import { useState } from "react";
import type { StudyPlan } from "@/lib/study/plan";
import { DayText } from "./DayText";
import { ExamDateDialog } from "./ExamDateDialog";

/** When the exam is, with the way to set or change it. */
export function ExamDate({
  certificationId,
  plan,
  onSaved,
}: {
  certificationId: string;
  plan: StudyPlan | null;
  onSaved: () => void;
}) {
  const t = useTranslations("ExamDate");
  const [isEditing, setIsEditing] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-small">
      <p className="font-semibold text-ink-muted">
        {plan
          ? t.rich("daysLeft", {
              days: plan.daysLeft,
              date: () => <DayText day={plan.examDay} />,
            })
          : t("none")}
      </p>
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="min-h-11 cursor-pointer font-semibold text-link underline hover:text-link-hover"
      >
        {t(plan ? "change" : "set")}
      </button>
      {isEditing && (
        <ExamDateDialog
          certificationId={certificationId}
          savedDay={plan?.examDay}
          onSaved={onSaved}
          onClose={() => setIsEditing(false)}
        />
      )}
    </div>
  );
}
