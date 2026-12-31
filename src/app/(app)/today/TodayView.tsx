"use client";

import { useTranslations } from "next-intl";
import { suggestToday } from "@/lib/study/suggestion";
import type { ExamInfo } from "@/server/content/exam-info";
import type { TaskInfo } from "@/server/content/tasks";
import { ProgressLoader } from "../progress/ProgressLoader";
import type { ProgressData } from "../progress/use-progress";
import { DoneToday } from "./DoneToday";
import { ExamDate } from "./ExamDate";
import { ExamPassed } from "./ExamPassed";
import { InBrief } from "./InBrief";
import { MockExamInvite } from "./MockExamInvite";
import { StudyPath } from "./StudyPath";
import { SuggestedActivity } from "./SuggestedActivity";

interface TodayViewProps {
  certificationId: string;
  info: ExamInfo;
  tasks: TaskInfo[];
  hasOpenSession: boolean;
  otherCertifications: { id: string; name: string }[];
  /** Different every time the server renders the page. */
  renderId: string;
}

export function TodayView(props: TodayViewProps) {
  return (
    <ProgressLoader certificationId={props.certificationId} version={props.renderId}>
      {(data, reload) => <LoadedToday {...props} {...data} onDateSaved={reload} />}
    </ProgressLoader>
  );
}

function LoadedToday({
  certificationId,
  info,
  tasks,
  hasOpenSession,
  otherCertifications,
  progress,
  sessions,
  onDateSaved,
}: TodayViewProps & ProgressData & { onDateSaved: () => void }) {
  const t = useTranslations("TodayView");
  const { plan } = progress;
  const isExamPast = plan !== null && plan.daysLeft < 0;
  const suggestion = suggestToday(progress, Math.max(...info.mockLengths));
  const labels = new Map(tasks.map(task => [task.code, task.label]));
  return (
    <>
      {isExamPast && (
        <ExamPassed
          certificationId={certificationId}
          examDay={plan.examDay}
          otherCertifications={otherCertifications}
          onDateSaved={onDateSaved}
        />
      )}
      <section
        aria-labelledby="today"
        className="flex flex-wrap items-center gap-8 rounded-card border border-line bg-surface p-5 sm:p-8"
      >
        <div className="flex min-w-0 flex-[999_1_26rem] flex-col gap-4">
          {!isExamPast && (
            <ExamDate certificationId={certificationId} plan={plan} onSaved={onDateSaved} />
          )}
          <h2 id="today" className="text-title-lg">
            {t("title")}
          </h2>
          {hasOpenSession ? (
            <p className="text-ink-soft">{t("openSession")}</p>
          ) : (
            <SuggestedActivity
              certificationId={certificationId}
              suggestion={suggestion}
              info={info}
              labels={labels}
            />
          )}
        </div>
        <StudyPath current={plan && !isExamPast ? plan.phase : null} />
      </section>
      <InBrief certificationId={certificationId} progress={progress} />
      <DoneToday certificationId={certificationId} today={progress.today} labels={labels} />
      {suggestion.kind !== "exam" && (
        <MockExamInvite certificationId={certificationId} info={info} sessions={sessions} />
      )}
    </>
  );
}
