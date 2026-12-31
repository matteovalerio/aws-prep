import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { READINESS_GOAL, type StudyProgress } from "@/lib/study/progress";
import { Button } from "@/ui/Button";
import { Dialog } from "@/ui/Dialog";
import { ProgressBar } from "@/ui/ProgressBar";
import { flashcardsPath } from "../app/sections";
import { useStartPractice } from "../session/use-start-practice";

/** Where the learner stands. A box with nothing to count says what will be there. */
export function InBrief({
  certificationId,
  progress: { answers, readiness, mistakes, dueCards },
}: {
  certificationId: string;
  progress: StudyProgress;
}) {
  const t = useTranslations("InBrief");
  return (
    <section aria-label={t("title")} className="grid gap-4 md:grid-cols-3">
      <Readiness readiness={answers > 0 ? readiness : null} />
      <Mistakes certificationId={certificationId} count={mistakes} />
      <Box title={t("flashcards.title")}>
        {dueCards > 0 && <FIGURE>{t("count", { count: dueCards })}</FIGURE>}
        <NOTE>{t(dueCards > 0 ? "flashcards.text" : "flashcards.none")}</NOTE>
        <Link
          href={flashcardsPath(certificationId)}
          className="mt-auto inline-flex min-h-11 items-center self-start font-semibold"
        >
          {t("flashcards.open")}
        </Link>
      </Box>
    </section>
  );
}

function Readiness({ readiness }: { readiness: number | null }) {
  const t = useTranslations("InBrief.readiness");
  const [isExplained, setIsExplained] = useState(false);
  return (
    <Box
      title={t("title")}
      action={
        <button
          type="button"
          aria-label={t("explain")}
          onClick={() => setIsExplained(true)}
          className="-my-2 size-11 cursor-pointer rounded-full border border-line-strong text-small text-ink-soft hover:text-ink"
        >
          ?
        </button>
      }
    >
      {readiness === null ? (
        <NOTE>{t("none")}</NOTE>
      ) : (
        <>
          <FIGURE>
            {t.rich("outOf100", {
              readiness,
              small: chunks => <span className="text-heading text-ink-muted">{chunks}</span>,
            })}
          </FIGURE>
          <ProgressBar label={t("title")} value={readiness} max={100} />
          <NOTE>{t("text", { goal: READINESS_GOAL })}</NOTE>
        </>
      )}
      {isExplained && (
        <Dialog title={t("explain")} onClose={() => setIsExplained(false)}>
          <p className="text-ink-soft">{t("explanation", { goal: READINESS_GOAL })}</p>
          <div className="flex justify-end">
            <Button onClick={() => setIsExplained(false)}>{t("close")}</Button>
          </div>
        </Dialog>
      )}
    </Box>
  );
}

function Mistakes({ certificationId, count }: { certificationId: string; count: number }) {
  const t = useTranslations("InBrief");
  const { start, starting, dialog } = useStartPractice();
  return (
    <Box title={t("mistakes.title")}>
      {count > 0 && <FIGURE>{t("count", { count })}</FIGURE>}
      <NOTE>{t(count > 0 ? "mistakes.text" : "mistakes.none")}</NOTE>
      {count > 0 && (
        <button
          type="button"
          aria-disabled={starting}
          onClick={() => start({ kind: "mistakes", certificationId })}
          className="mt-auto min-h-11 cursor-pointer self-start font-semibold text-link underline hover:text-link-hover aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
        >
          {t(starting ? "mistakes.starting" : "mistakes.open")}
        </button>
      )}
      {dialog}
    </Box>
  );
}

function Box({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-sans text-small font-semibold text-ink-soft">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

const FIGURE = ({ children }: { children: ReactNode }) => (
  <p className="font-display text-figure font-semibold">{children}</p>
);

const NOTE = ({ children }: { children: ReactNode }) => (
  <p className="text-small text-ink-muted">{children}</p>
);
