import { useTranslations } from "next-intl";
import type { SessionState } from "@/lib/study/session";

type Mark = SessionState["questions"][number];

/** Every question with its state. A click opens it. */
export function QuestionMap({
  marks,
  current,
  onOpen,
}: {
  marks: Mark[];
  current: number;
  onOpen: (position: number) => void;
}) {
  const t = useTranslations("QuestionMap");
  const answered = marks.filter(mark => mark.answered).length;
  return (
    <section
      aria-label={t("title")}
      className="flex flex-[1_1_17.5rem] flex-col gap-3.5 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="text-lead">{t("title")}</h2>
      <p className="text-small text-ink-soft">
        {t("counts", {
          answered,
          flagged: marks.filter(mark => mark.flagged).length,
          left: marks.length - answered,
        })}
      </p>
      <ol className="grid grid-cols-5 gap-1.5 sm:max-md:grid-cols-10">
        {marks.map(({ answered: isAnswered, flagged }, index) => {
          const position = index + 1;
          const isCurrent = position === current;
          return (
            <li key={position}>
              <button
                type="button"
                aria-current={isCurrent || undefined}
                aria-label={t("question", {
                  position,
                  answered: String(isAnswered),
                  flagged: String(flagged),
                })}
                onClick={() => onOpen(position)}
                className={`min-h-11 w-full cursor-pointer rounded-nav border text-small font-semibold ${cellColors(isCurrent, isAnswered)} ${flagged ? "border-warning-line inset-ring-1 inset-ring-warning-line" : "border-line-strong"}`}
              >
                {position}
                {flagged && "?"}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-caption text-ink-muted">{t("legend")}</p>
    </section>
  );
}

function cellColors(isCurrent: boolean, isAnswered: boolean): string {
  if (isCurrent) return "bg-accent text-on-accent";
  return isAnswered ? "bg-accent-soft text-ink" : "bg-surface text-ink-soft";
}
