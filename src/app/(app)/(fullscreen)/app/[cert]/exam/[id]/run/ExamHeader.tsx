import { useTranslations } from "next-intl";
import type { ExamSize } from "@/lib/study/exam-length";
import { formatClock } from "@/lib/utils";
import { Button } from "@/ui/Button";

const LAST_MINUTES = 5;

export function ExamHeader({
  position,
  total,
  size,
  secondsLeft,
  onQuit,
  onSubmit,
}: {
  position: number;
  total: number;
  size: ExamSize;
  secondsLeft: number;
  onQuit: () => void;
  onSubmit: () => void;
}) {
  const t = useTranslations("ExamHeader");
  const tSize = useTranslations("ExamSize");
  const isEnding = secondsLeft <= LAST_MINUTES * 60;
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <Button variant="neutral" onClick={onQuit}>
          {t("quit")}
        </Button>
        <div className="order-last flex-[1_1_100%] sm:order-none sm:flex-[1_1_12rem]">
          <h1 className="font-sans text-small font-semibold">
            {t("position", { position, total })} · {t("exam")} · {tSize(size)}
          </h1>
          <progress
            aria-label={t("progress")}
            value={position}
            max={total}
            className="mt-1.5 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-surface-muted [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:bg-accent"
          />
        </div>
        <div className={`ml-auto text-right ${isEnding ? "text-on-warning-soft" : ""}`}>
          <span
            role="timer"
            aria-label={t("timeLeft")}
            className="font-display text-heading font-bold tabular-nums"
          >
            {formatClock(secondsLeft)}
          </span>
          <p role="status" className="text-micro font-semibold empty:hidden">
            {isEnding && t("lastMinutes", { minutes: LAST_MINUTES })}
          </p>
        </div>
        <Button onClick={onSubmit}>{t("submit")}</Button>
      </div>
    </header>
  );
}
