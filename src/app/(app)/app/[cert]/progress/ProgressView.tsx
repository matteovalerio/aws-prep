"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";
import type { ExamInfo } from "@/server/content/exam-info";
import type { TaskInfo } from "@/server/content/tasks";
import { Button, ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { DomainResults } from "../../../result/DomainResults";
import { sectionPath } from "../../sections";
import { ActivityChart } from "./ActivityChart";
import { ExamForecast } from "./ExamForecast";
import { RecentSessions } from "./RecentSessions";
import { Summary } from "./Summary";
import { TaskChart } from "./TaskChart";
import { TaskList } from "./TaskList";
import { type ProgressData, useProgress } from "./use-progress";

interface ProgressViewProps {
  certificationId: string;
  info: ExamInfo;
  tasks: TaskInfo[];
}

export function ProgressView(props: ProgressViewProps) {
  const t = useTranslations("ProgressView");
  const { data, problem, retry } = useProgress(props.certificationId);
  const view = useRef<HTMLDivElement>(null);

  return (
    <div ref={view} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {!data && !problem && <p role="status">{t("loading")}</p>}
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t(problem)}</p>
          <Button
            variant="secondary"
            onClick={() => {
              // This button is about to go.
              view.current?.focus();
              retry();
            }}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {data && <LoadedProgress {...props} {...data} />}
    </div>
  );
}

function LoadedProgress({
  certificationId,
  info,
  tasks,
  progress,
  sessions,
}: ProgressViewProps & ProgressData) {
  const t = useTranslations("ProgressView");
  if (sessions.length === 0) {
    return (
      <Card title={t("empty.title")}>
        <p className="text-ink-soft">{t("empty.text")}</p>
        <div>
          <ButtonLink href={sectionPath(certificationId, "exam")}>{t("empty.start")}</ButtonLink>
        </div>
      </Card>
    );
  }

  const labels = new Map(tasks.map(task => [task.code, task]));
  const taskProgress = progress.tasks.flatMap(task => {
    const names = labels.get(task.code);
    return names ? [{ ...names, ...task }] : [];
  });
  return (
    <>
      <Summary progress={progress} sessions={sessions} />
      {progress.plan && <ExamForecast plan={progress.plan} passMark={info.passMark} />}
      <DomainResults
        results={progress.domains.map(domain => ({ ...domain, total: domain.answers }))}
        info={info}
      />
      {taskProgress.length > 0 && (
        <>
          <TaskList certificationId={certificationId} tasks={taskProgress} />
          <TaskChart tasks={taskProgress} domains={info.domains} />
        </>
      )}
      <ActivityChart activity={progress.days} domains={info.domains} />
      <RecentSessions certificationId={certificationId} sessions={sessions} info={info} />
    </>
  );
}
