import { signInAgain } from "../sign-in-again";
import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  MAX_REPORT_DETAILS,
  type QuestionReport,
  REPORT_REASONS,
} from "@/lib/study/question-reports";
import type { SessionQuestion } from "@/lib/study/session";
import { Button } from "@/ui/Button";
import { Dialog } from "@/ui/Dialog";
import { TextAreaField } from "@/ui/Field";
import { reportQuestion, StudyApiError } from "../study-api";
import { ProposedAnswer } from "./ProposedAnswer";

type Reason = QuestionReport["reason"];
type Problem = "failed" | "alreadyReported" | "tooMany" | "signedOut";

/** What a learner can judge only after seeing the correction. */
const NEEDS_OUTCOME: Reason[] = ["wrong_solution", "wrong_explanation"];

export function ReportDialog({
  sessionId,
  question,
  locale,
  onClose,
}: {
  sessionId: string;
  question: SessionQuestion;
  locale: string;
  onClose: () => void;
}) {
  const t = useTranslations("ReportDialog");
  const { position, task, type, content, outcome } = question;
  const [reason, setReason] = useState<Reason | null>(null);
  const [proposedAnswer, setProposedAnswer] = useState<unknown>(null);
  const [details, setDetails] = useState("");
  const [notify, setNotify] = useState(true);
  const [request, setRequest] = useState<"idle" | "sending" | "sent" | Problem>("idle");
  const reasons = REPORT_REASONS.filter(name => outcome || !NEEDS_OUTCOME.includes(name));

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason || request === "sending") return;
    setRequest("sending");
    try {
      await reportQuestion(sessionId, position, {
        reason,
        details,
        notify,
        ...(reason === "wrong_solution" && proposedAnswer !== null && { proposedAnswer }),
      });
      setRequest("sent");
    } catch (error) {
      setRequest(toProblem(error));
    }
  };

  if (request === "sent") return <ReportSent notify={notify} onClose={onClose} />;
  return (
    <Dialog title={t("title")} onClose={onClose}>
      <p className="text-small text-ink-muted">
        {task ? t("positionAndTask", { position, task }) : t("position", { position })}
      </p>
      <form onSubmit={send} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">{t("reason")}</legend>
          {reasons.map(name => (
            <label
              key={name}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-line-strong px-3.5 py-2 has-checked:border-accent-line has-checked:bg-accent-soft has-checked:inset-ring-1 has-checked:inset-ring-accent-line"
            >
              <input
                type="radio"
                name="reason"
                required
                checked={name === reason}
                onChange={() => {
                  setReason(name);
                  setRequest("idle");
                }}
                className="size-5 shrink-0"
              />
              {t(`reasons.${name}`)}
            </label>
          ))}
        </fieldset>
        {reason === "wrong_solution" && (
          <ProposedAnswer
            type={type}
            content={content}
            answer={proposedAnswer}
            onAnswer={setProposedAnswer}
            locale={locale}
          />
        )}
        <TextAreaField
          label={t("details")}
          hint={t("detailsHint")}
          rows={3}
          maxLength={MAX_REPORT_DETAILS}
          value={details}
          onChange={event => setDetails(event.target.value)}
        />
        <label className="flex min-h-11 items-center gap-3 text-compact">
          <input
            type="checkbox"
            checked={notify}
            onChange={event => setNotify(event.target.checked)}
            className="size-5 shrink-0"
          />
          {t("notify")}
        </label>
        <p role="alert" className="text-small text-on-warning-soft empty:hidden">
          {request !== "idle" &&
            request !== "sending" &&
            t.rich(`problems.${request}`, signInAgain)}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="neutral" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={request === "sending"}>
            {request === "sending" ? t("sending") : t("send")}
          </Button>
        </div>
      </form>
      <p className="text-caption text-ink-muted">{t("noEffect")}</p>
    </Dialog>
  );
}

function ReportSent({ notify, onClose }: { notify: boolean; onClose: () => void }) {
  const t = useTranslations("ReportDialog");
  const text = useRef<HTMLParagraphElement>(null);
  useEffect(() => text.current?.focus(), []);
  return (
    <Dialog title={t("sent.title")} onClose={onClose}>
      <p ref={text} tabIndex={-1} className="text-ink-soft outline-none">
        {t(notify ? "sent.notify" : "sent.text")}
      </p>
      <div className="flex justify-end">
        <Button onClick={onClose}>{t("close")}</Button>
      </div>
    </Dialog>
  );
}

function toProblem(error: unknown): Problem {
  if (!(error instanceof StudyApiError)) return "failed";
  if (error.issues.includes("already_reported")) return "alreadyReported";
  if (error.status === 429) return "tooMany";
  return error.status === 401 ? "signedOut" : "failed";
}
