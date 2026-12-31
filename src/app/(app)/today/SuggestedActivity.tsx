import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { formatDuration } from "@/i18n/format-duration";
import { COVERED_SHARE } from "@/lib/study/choose-questions";
import { examMinutes } from "@/lib/study/exam-length";
import { COVERED_ACCURACY } from "@/lib/study/progress";
import type { SessionRequest } from "@/lib/study/session";
import { isToSee, type Suggestion } from "@/lib/study/suggestion";
import type { ExamInfo } from "@/server/content/exam-info";
import { Button, ButtonLink } from "@/ui/Button";
import { flashcardsPath, rulesPath, sectionPath } from "../app/sections";
import { useStartPractice } from "../session/use-start-practice";

/** What to do now and the button that starts it. */
export function SuggestedActivity({
  certificationId,
  suggestion,
  info,
  labels,
}: {
  certificationId: string;
  suggestion: Suggestion;
  info: ExamInfo;
  /** Names of the tasks, by code. */
  labels: Map<string, string>;
}) {
  const t = useTranslations("SuggestedActivity");
  const format = useFormatter();
  const { start, starting, dialog } = useStartPractice();
  const minutes = "length" in suggestion ? examMinutes(suggestion.length, info) : 0;
  return (
    <>
      <p className="max-w-reading text-ink-soft">
        <Description suggestion={suggestion} minutes={minutes} labels={labels} />
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {suggestion.kind === "flashcards" && (
          <ButtonLink href={flashcardsPath(certificationId)}>{t("openFlashcards")}</ButtonLink>
        )}
        {suggestion.kind === "rules" && (
          <ButtonLink href={rulesPath(certificationId)}>{t("rules")}</ButtonLink>
        )}
        {suggestion.kind !== "flashcards" && suggestion.kind !== "rules" && (
          <Button
            aria-disabled={starting}
            onClick={() => start(toRequest(certificationId, suggestion))}
          >
            {starting
              ? t("starting")
              : t(suggestion.kind === "exam" ? "startExam" : "start", {
                  time: formatDuration(format, minutes * 60),
                })}
          </Button>
        )}
        <TextLink href={sectionPath(certificationId, "study")}>{t("choose")}</TextLink>
        {(suggestion.kind === "mistakes" || suggestion.kind === "flashcards") && (
          <TextLink href={rulesPath(certificationId)}>{t("rules")}</TextLink>
        )}
      </div>
      {suggestion.kind === "task" && suggestion.coverageLength !== null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
          <p className="flex-[1_1_17rem] text-small text-ink-muted">
            {t("cover", {
              count: suggestion.coverageLength,
              seen: COVERED_SHARE,
              correct: COVERED_ACCURACY,
            })}
          </p>
          <Button
            variant="secondary"
            aria-disabled={starting}
            onClick={() => start({ kind: "coverage", certificationId, task: suggestion.task.code })}
          >
            {t("stay", { code: suggestion.task.code, count: suggestion.coverageLength })}
          </Button>
        </div>
      )}
      {dialog}
    </>
  );
}

function toRequest(
  certificationId: string,
  suggestion: Exclude<Suggestion, { kind: "flashcards" | "rules" }>,
): SessionRequest {
  switch (suggestion.kind) {
    case "intro":
      return { kind: "intro", certificationId };
    case "task": {
      const { task, length } = suggestion;
      return { kind: "practice", certificationId, domains: [], tasks: [task.code], length };
    }
    case "practice":
      return { ...suggestion, certificationId, domains: [], tasks: [] };
    case "exam":
    case "mistakes":
      return { ...suggestion, certificationId };
  }
}

function Description({
  suggestion,
  minutes,
  labels,
}: {
  suggestion: Suggestion;
  minutes: number;
  labels: Map<string, string>;
}) {
  const t = useTranslations("SuggestedActivity.text");
  if (suggestion.kind === "rules") return t("rules");
  if (suggestion.kind !== "task") {
    return t(suggestion.kind, { count: suggestion.length, minutes });
  }
  const { task, length } = suggestion;
  return t.rich(isToSee(task) ? "taskToSee" : "taskToImprove", {
    count: length,
    name: `${task.code} ${labels.get(task.code) ?? ""}`.trim(),
    seen: task.seen,
    questions: task.questions,
    // Rounded down, or it could read as the share that is enough.
    share: Math.floor((100 * task.correct) / Math.max(1, task.answers)) / 100,
    strong: chunks => <strong className="text-ink">{chunks}</strong>,
  });
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center font-semibold">
      {children}
    </Link>
  );
}
