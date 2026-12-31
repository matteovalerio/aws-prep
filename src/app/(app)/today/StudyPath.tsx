import { useTranslations } from "next-intl";
import { PHASES, type StudyPlan } from "@/lib/study/plan";

/** The three phases up to the exam. `current` is null without a date ahead. */
export function StudyPath({ current }: { current: StudyPlan["phase"] | null }) {
  const t = useTranslations("StudyPath");
  return (
    <div className="flex-[1_1_16rem] rounded-panel bg-page p-5 text-small">
      <h2 className="mb-3 font-sans text-small font-semibold text-ink-soft">{t("title")}</h2>
      <ol className="flex flex-col gap-3">
        {PHASES.map(({ id, from }, i) => {
          const isCurrent = id === current;
          return (
            <li key={id} aria-current={isCurrent ? "step" : undefined} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className={`grid size-6 shrink-0 place-items-center rounded-full text-micro font-semibold ${isCurrent ? "bg-accent text-on-accent" : "bg-line-strong text-ink-soft"}`}
              >
                {i + 1}
              </span>
              <span>
                <span className={isCurrent ? "font-semibold" : undefined}>
                  {t(`${id}.${isCurrent ? "now" : "name"}`)}
                </span>
                <span className="block text-ink-muted">
                  {t(`${id}.days`, { from, to: i === 0 ? from : PHASES[i - 1].from - 1 })}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      {!current && <p className="mt-3 text-ink-muted">{t("noDate")}</p>}
    </div>
  );
}
