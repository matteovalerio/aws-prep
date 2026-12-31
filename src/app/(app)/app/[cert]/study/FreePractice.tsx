"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import {
  chosenTasks,
  countQuestions,
  offeredLengths,
  tasksToChoose,
  toggle,
  toPracticeRequest,
} from "@/lib/study/practice-choice";
import type { TaskInfo } from "@/server/content/tasks";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { FilterButton } from "@/ui/FilterButton";
import { useStartPractice } from "../../../session/use-start-practice";

const DEFAULT_LENGTH = 20;

export function FreePractice({
  certificationId,
  domains,
  tasks,
}: {
  certificationId: string;
  domains: { key: string; label: string; weight: number; questions: number }[];
  tasks: (TaskInfo & { questions: number })[];
}) {
  const t = useTranslations("FreePractice");
  const { start, starting, dialog } = useStartPractice();
  const [choice, setChoice] = useState({ domains: [] as string[], tasks: [] as string[] });
  const [showsTasks, setShowsTasks] = useState(false);
  const [wantedLength, setWantedLength] = useState(DEFAULT_LENGTH);
  const taskList = useId();

  const available = countQuestions(choice, domains, tasks);
  const tasksChosen = chosenTasks(choice, tasks).length;
  const lengths = offeredLengths(available);
  // With too few questions for the length wanted, it takes them all.
  const length = lengths.find(offered => offered >= wantedLength) ?? available;

  return (
    <Card title={t("title")}>
      <p className="text-compact text-ink-muted">{t("text")}</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-small font-semibold">{t("domains")}</legend>
        <div className="flex flex-wrap gap-2">
          {domains.map(({ key, label, weight }) => (
            <FilterButton
              key={key}
              selected={choice.domains.includes(key)}
              onSelect={() => setChoice({ ...choice, domains: toggle(choice.domains, key) })}
            >
              {t("domain", { label, share: weight / 100 })}
            </FilterButton>
          ))}
        </div>
        {tasks.length > 0 && (
          <button
            type="button"
            aria-expanded={showsTasks}
            aria-controls={taskList}
            onClick={() => setShowsTasks(!showsTasks)}
            className="min-h-11 cursor-pointer self-start text-left text-small font-medium text-link hover:text-link-hover"
          >
            {showsTasks
              ? t("hideTasks")
              : t("showTasks", { count: tasks.length, chosen: tasksChosen })}
          </button>
        )}
        <div id={taskList} hidden={!showsTasks}>
          {tasksToChoose(tasks, choice).map(({ code, label, questions }) => (
            <label
              key={code}
              className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5 text-compact"
            >
              <input
                type="checkbox"
                checked={choice.tasks.includes(code)}
                onChange={() => setChoice({ ...choice, tasks: toggle(choice.tasks, code) })}
                className="size-5 shrink-0"
              />
              <span className="min-w-0 flex-1">
                {code} {label}
              </span>
              <span className="text-small text-ink-muted">{t("questions", { questions })}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-small font-semibold">{t("length")}</legend>
        <div className="inline-flex max-w-full flex-wrap gap-2">
          {lengths.map(offered => (
            <label
              key={offered}
              className="flex min-h-11 min-w-14 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-surface px-3 has-checked:border-transparent has-checked:bg-accent has-checked:font-semibold has-checked:text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-line"
            >
              <input
                type="radio"
                name="length"
                checked={offered === length}
                onChange={() => setWantedLength(offered)}
                className="sr-only"
              />
              {offered === available ? t("all", { count: available }) : offered}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Button
          aria-disabled={starting}
          disabled={available === 0}
          onClick={() => start(toPracticeRequest(certificationId, choice, tasks, length))}
        >
          {starting ? t("starting") : t("start")}
        </Button>
      </div>
      {dialog}
    </Card>
  );
}
