import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { formatDay } from "@/i18n/format-day";
import { type DeckRun, summarize } from "@/lib/study/deck-run";
import type { CardId } from "@/lib/study/flashcards";
import { Button, ButtonLink } from "@/ui/Button";
import { sectionPath } from "../../../../../app/sections";

const COUNTS = ["known", "hard", "again"] as const;

/** Nothing left to review now, maybe after reviewing some cards. */
export function FlashcardsDone({
  certificationId,
  run,
  total,
  nextDueAt,
  onStudyAhead,
}: {
  certificationId: string;
  run: DeckRun<CardId>;
  /** Cards in the whole deck. */
  total: number;
  nextDueAt: Date | null;
  onStudyAhead: () => void;
}) {
  const t = useTranslations("FlashcardsDone");
  const locale = useLocale();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const reviewed = run.firstRatings.size;
  const counts = summarize(run);

  return (
    <section className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 sm:p-8">
      <div>
        <h1 ref={title} tabIndex={-1} className="text-title-sm outline-none">
          {reviewed > 0 ? t("finished") : t(total > 0 ? "nothingDue" : "empty")}
        </h1>
        <p className="mt-1 text-ink-muted">
          {reviewed > 0 && t("reviewed", { count: reviewed })}{" "}
          {nextDueAt && t("next", { day: formatDay(locale, nextDueAt) })}
          {total === 0 && t("emptyText")}
        </p>
      </div>
      {reviewed > 0 && (
        <div className="flex flex-col gap-2">
          <dl className="grid gap-3 sm:grid-cols-3">
            {COUNTS.map(name => (
              <div key={name} className="rounded-panel bg-page p-3.5">
                <dt className="text-small text-ink-muted">{t(name)}</dt>
                <dd className="font-display text-title-sm font-semibold">{counts[name]}</dd>
              </div>
            ))}
          </dl>
          <p className="text-small text-ink-muted">{t("firstTry")}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <ButtonLink href={sectionPath(certificationId, "today")}>{t("today")}</ButtonLink>
        {total > 0 && (
          <Button variant="neutral" onClick={onStudyAhead}>
            {t("ahead")}
          </Button>
        )}
      </div>
    </section>
  );
}
