import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BOX_DAYS } from "@/lib/srs";
import { daysUntilBack, RATINGS } from "@/lib/study/flashcards";
import type { Rating } from "@/types";
import { Button } from "@/ui/Button";
import { Tag } from "@/ui/Tag";
import type { BrowserCard } from "../../../../../study-api";
import { useCardKeys } from "./use-card-keys";

const RATING_COLORS = {
  again: "text-on-warning-soft",
  hard: "text-ink",
  good: "text-ink",
  easy: "text-on-success-soft",
} as const satisfies Record<Rating, string>;

/** One card, first its front alone. Rating it is possible only after seeing the back. */
export function Flashcard({
  card,
  domains,
  locale,
  takesFocus,
  busy,
  onRate,
}: {
  card: BrowserCard;
  domains: { key: string; label: string }[];
  /** Language of the card. */
  locale: string;
  /** For the cards after the first: the button just used is gone. */
  takesFocus: boolean;
  busy: boolean;
  onRate: (rating: Rating) => void;
}) {
  const t = useTranslations("Flashcard");
  const [flipped, setFlipped] = useState(false);
  const section = useRef<HTMLElement>(null);
  const flip = () => setFlipped(!flipped);
  useEffect(() => {
    if (takesFocus) section.current?.focus();
  }, [takesFocus]);
  useCardKeys(flip, rating => {
    if (flipped && !busy) onRate(rating);
  });

  return (
    <>
      <CardTags card={card} domains={domains} locale={locale} />
      <section
        ref={section}
        tabIndex={-1}
        aria-label={t("label")}
        className="flex min-h-65 flex-col gap-5 rounded-card border border-line bg-surface p-5 outline-none sm:p-8"
      >
        {card.source === "flashcard" ? (
          <h1 lang={locale} className="text-title-sm">
            {card.front}
          </h1>
        ) : (
          <h1
            lang={locale}
            className="font-sans text-lead leading-relaxed font-medium whitespace-pre-line"
          >
            {card.prompt}
          </h1>
        )}
        <div aria-live="polite">
          {flipped ? (
            <div className="border-t border-line pt-5 text-lead leading-relaxed">
              <CardBack card={card} locale={locale} />
            </div>
          ) : (
            <p className="text-ink-muted">{t("think")}</p>
          )}
        </div>
        <div className="mt-auto">
          <Button variant={flipped ? "neutral" : "primary"} onClick={flip}>
            {flipped ? t("flipBack") : t("flip")}
          </Button>
        </div>
      </section>
      {flipped && (
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-body">{t("rate")}</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {RATINGS.map((rating, index) => (
              <button
                key={rating}
                type="button"
                disabled={busy}
                onClick={() => onRate(rating)}
                className="min-h-18 cursor-pointer rounded-panel border border-line-strong bg-surface px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-60"
              >
                <strong className={`block ${RATING_COLORS[rating]}`}>
                  {t(`ratings.${rating}`)}
                </strong>
                <span className="text-caption text-ink-muted">
                  {t("back", { key: index + 1, days: daysUntilBack(card.review, rating) })}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <p className="text-small text-ink-muted">{t("keys")}</p>
    </>
  );
}

function CardTags({
  card,
  domains,
  locale,
}: {
  card: BrowserCard;
  domains: { key: string; label: string }[];
  locale: string;
}) {
  const t = useTranslations("Flashcard");
  const { review } = card;
  return (
    <div className="flex flex-wrap gap-2">
      {card.source === "flashcard" ? (
        <Tag tone="accent">
          <span lang={locale}>{card.category}</span>
        </Tag>
      ) : (
        <>
          <Tag tone="accent">{domains.find(d => d.key === card.domain)?.label ?? card.domain}</Tag>
          <Tag>{t("fromMistake")}</Tag>
        </>
      )}
      <Tag>
        {review
          ? t("seen", { count: review.reps, level: review.box + 1, levels: BOX_DAYS.length })
          : t("new")}
      </Tag>
    </div>
  );
}

function CardBack({ card, locale }: { card: BrowserCard; locale: string }) {
  const t = useTranslations("Flashcard");
  if (card.source === "flashcard") {
    return (
      <p lang={locale} className="whitespace-pre-line">
        {card.back}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <ul lang={locale} className="flex flex-col gap-2 font-semibold text-on-success-soft">
        {card.solution.map(text => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <BackSection title={t("rule")}>
        <p lang={locale}>{card.takeaway}</p>
      </BackSection>
      <BackSection title={t("why")}>
        <p lang={locale} className="text-compact text-ink-soft">
          {card.explanation}
        </p>
      </BackSection>
    </div>
  );
}

function BackSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-1 font-sans text-body">{title}</h2>
      {children}
    </div>
  );
}
