import { signInAgain } from "../sign-in-again";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { CONCEPT_LENGTH } from "@/lib/study/practice-choice";
import type { SessionResult } from "@/lib/study/results";
import { type Verdict, verdictOf } from "@/lib/study/review";
import type { SessionQuestion } from "@/lib/study/session";
import type { ConceptInfo } from "@/server/content/concepts";
import { Button } from "@/ui/Button";
import { Tag } from "@/ui/Tag";
import { Correction } from "../question/Correction";
import { ReportProblem } from "../question/ReportProblem";
import { isSignedOut, readQuestion } from "../study-api";

const TONES = {
  right: "success",
  wrong: "warning",
  blank: "warning",
  pending: "neutral",
} as const satisfies Record<Verdict, string>;

/** One line that opens the whole question, read from the server the first time. */
export function ReviewedQuestion({
  sessionId,
  question,
  concepts,
  practice,
  locale,
}: {
  sessionId: string;
  question: SessionResult["questions"][number];
  /** The topics of this question. */
  concepts: ConceptInfo[];
  practice: { starting: boolean; start: (concept: ConceptInfo) => void };
  /** Language of the question. */
  locale: string;
}) {
  const t = useTranslations("ReviewedQuestion");
  const [details, setDetails] = useState<SessionQuestion | null>(null);
  const [request, setRequest] = useState<"idle" | "loading" | "failed" | "signedOut">("idle");
  const summary = useRef<HTMLElement>(null);
  const { position, prompt, task, flagged } = question;
  const verdict = verdictOf(question);

  const load = () => {
    setRequest("loading");
    readQuestion(sessionId, position).then(
      question => {
        setDetails(question);
        setRequest("idle");
      },
      error => setRequest(isSignedOut(error) ? "signedOut" : "failed"),
    );
  };

  const retry = () => {
    // The button is about to go: without this the keyboard focus would be lost.
    summary.current?.focus();
    load();
  };

  return (
    <details
      className="group"
      onToggle={event => {
        if (event.currentTarget.open && !details && request !== "loading") load();
      }}
    >
      <summary
        ref={summary}
        className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-2 py-2"
      >
        <span
          aria-hidden="true"
          className="text-heading leading-none text-ink-muted group-open:rotate-90"
        >
          ›
        </span>
        <Tag tone={TONES[verdict]}>{t(`verdicts.${verdict}`)}</Tag>
        {flagged && <Tag>{t("flagged")}</Tag>}
        <span
          lang={locale}
          className="line-clamp-2 flex-[1_1_17.5rem] font-medium group-open:line-clamp-none group-open:whitespace-pre-line"
        >
          {prompt}
        </span>
        <span className="text-small text-ink-muted">
          {task ? t("positionAndTask", { position, task }) : t("position", { position })}
        </span>
      </summary>
      <div className="flex flex-col gap-3 pt-2 pb-4">
        {details?.outcome && (
          <>
            <Correction question={details} outcome={details.outcome} locale={locale} />
            <div className="flex flex-wrap gap-3">
              {concepts.map(concept => (
                <Button
                  key={concept.id}
                  variant="secondary"
                  aria-disabled={practice.starting}
                  onClick={() => practice.start(concept)}
                >
                  {t("practice", {
                    concept: concept.label,
                    count: Math.min(concept.questions, CONCEPT_LENGTH),
                  })}
                </Button>
              ))}
              <ReportProblem sessionId={sessionId} question={details} locale={locale} />
            </div>
          </>
        )}
        {request === "loading" && <p role="status">{t("loading")}</p>}
        {(request === "failed" || request === "signedOut") && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p>{t.rich(request, signInAgain)}</p>
            <Button variant="secondary" onClick={retry}>
              {t("retry")}
            </Button>
          </div>
        )}
      </div>
    </details>
  );
}
