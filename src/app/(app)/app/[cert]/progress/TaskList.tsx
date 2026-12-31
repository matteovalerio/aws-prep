import { useTranslations } from "next-intl";
import { useState } from "react";
import { COVERED_SHARE } from "@/lib/study/choose-questions";
import { COVERED_ACCURACY, type TaskProgress } from "@/lib/study/progress";
import type { TaskInfo } from "@/server/content/tasks";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { useStartPractice } from "../../../session/use-start-practice";

const SHOWN = 6;

export function TaskList({
  certificationId,
  tasks,
}: {
  certificationId: string;
  tasks: (TaskProgress & TaskInfo)[];
}) {
  const t = useTranslations("TaskList");
  const { start, starting, dialog } = useStartPractice();
  const [showsAll, setShowsAll] = useState(false);
  return (
    <Card title={t("title", { count: tasks.length })}>
      <p className="text-compact text-ink-muted">
        {t("explanation", { seen: COVERED_SHARE, correct: COVERED_ACCURACY })}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {tasks.slice(0, showsAll ? undefined : SHOWN).map(task => (
          <TaskTile
            key={task.code}
            task={task}
            starting={starting}
            onStart={() => start({ kind: "coverage", certificationId, task: task.code })}
          />
        ))}
      </ul>
      {dialog}
      {tasks.length > SHOWN && (
        <div>
          <Button
            variant="secondary"
            aria-expanded={showsAll}
            onClick={() => setShowsAll(!showsAll)}
          >
            {showsAll ? t("showFewer") : t("showAll", { count: tasks.length })}
          </Button>
        </div>
      )}
    </Card>
  );
}

/** Starts a practice session on the task. */
function TaskTile({
  task,
  starting,
  onStart,
}: {
  task: TaskProgress & TaskInfo;
  starting: boolean;
  onStart: () => void;
}) {
  const t = useTranslations("TaskList");
  const { code, label, seen, questions, covered } = task;
  const share = questions === 0 ? 0 : seen / questions;
  const started = seen > 0 ? "border-line-strong" : "border-dashed border-line-strong";
  return (
    <li className="flex">
      <button
        type="button"
        aria-disabled={starting}
        disabled={questions === 0}
        onClick={onStart}
        className={`flex min-h-12 w-full cursor-pointer items-center text-left hover:border-accent-line disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-disabled:opacity-60 gap-2.5 rounded-control border px-3 py-2 text-small ${covered ? "border-success-line-soft bg-success-soft" : started}`}
      >
        <span
          className={`shrink-0 text-caption font-semibold ${covered ? "text-on-success-soft" : "text-ink-soft"}`}
        >
          {covered && (
            <>
              <span aria-hidden="true">✓ </span>
              <span className="sr-only">{t("covered")} </span>
            </>
          )}
          {t("seen", { seen, questions, share })}
        </span>
        <span>
          {code} {label}
        </span>
      </button>
    </li>
  );
}
