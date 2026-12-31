"use client";

import { signInAgain } from "../../../../../sign-in-again";
import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/ui/Button";
import { ProgressBar } from "@/ui/ProgressBar";
import { sectionPath } from "../../../../../app/sections";
import { Flashcard } from "./Flashcard";
import { FlashcardsDone } from "./FlashcardsDone";
import { useDeck } from "./use-deck";

export function FlashcardRun({
  certificationId,
  domains,
  cardLocale,
}: {
  certificationId: string;
  domains: { key: string; label: string }[];
  /** Language of the cards. */
  cardLocale: string;
}) {
  const t = useTranslations("FlashcardRun");
  const { run, loaded, saving, takesFocus, problem, rate, studyAhead, reload } =
    useDeck(certificationId);
  const card = run.queue.at(0);

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-reading flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <ButtonLink variant="neutral" href={sectionPath(certificationId, "study")}>
            {t("quit")}
          </ButtonLink>
          {card && (
            <>
              <div className="flex-[1_1_10rem]">
                <p className="text-small font-semibold">
                  {t("remaining", { count: run.remaining })}
                </p>
                <ProgressBar
                  label={t("progress")}
                  value={run.done}
                  max={run.done + run.remaining}
                />
              </div>
              {run.firstRatings.size > 0 && (
                <p className="text-small text-ink-soft">
                  {t("reviewed", { count: run.firstRatings.size })}
                </p>
              )}
            </>
          )}
        </div>
      </header>
      <main className="mx-auto flex max-w-reading flex-col gap-4 px-4 pt-6 pb-16 sm:px-6">
        {card && (
          <Flashcard
            key={run.turns}
            card={card}
            domains={domains}
            locale={cardLocale}
            takesFocus={takesFocus}
            busy={saving}
            onRate={rate}
          />
        )}
        {!card && loaded && (
          <FlashcardsDone
            certificationId={certificationId}
            run={run}
            total={loaded.total}
            nextDueAt={loaded.nextDueAt}
            onStudyAhead={studyAhead}
          />
        )}
        {!loaded && !problem && <p role="status">{t("loading")}</p>}
        {problem && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p>{t.rich(`problems.${problem}`, signInAgain)}</p>
            {!card && (
              <Button variant="secondary" onClick={reload}>
                {t("retry")}
              </Button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
