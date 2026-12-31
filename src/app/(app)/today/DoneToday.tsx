import Link from "next/link";
import { useTranslations } from "next-intl";
import type { StudyProgress } from "@/lib/study/progress";
import { sectionPath } from "../app/sections";

/** What was answered today, task by task. */
export function DoneToday({
  certificationId,
  today,
  labels,
}: {
  certificationId: string;
  today: StudyProgress["today"];
  /** Names of the tasks, by code. */
  labels: Map<string, string>;
}) {
  const t = useTranslations("DoneToday");
  return (
    <section aria-labelledby="done" className="rounded-card border border-line bg-surface p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="done" className="text-heading">
          {t("title")}
        </h2>
        {today.total > 0 && (
          <p className="text-ink-soft">
            {t("sessions", { count: today.sessions })} · <Answers {...today} />
          </p>
        )}
      </div>
      {today.total === 0 && <p className="mt-2 text-compact text-ink-muted">{t("none")}</p>}
      <ul className="mt-3 text-compact empty:hidden">
        {today.tasks.map(task => (
          <li
            key={task.code}
            className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-line py-2.5"
          >
            <span>
              {task.code} {labels.get(task.code)}
            </span>
            <span className="text-ink-soft">
              <Answers {...task} />
            </span>
          </li>
        ))}
      </ul>
      <Link
        href={sectionPath(certificationId, "progress")}
        className="mt-1 inline-flex min-h-11 items-center font-semibold"
      >
        {t("history")}
      </Link>
    </section>
  );
}

function Answers({ total, percent }: { total: number; percent: number | null }) {
  const t = useTranslations("DoneToday");
  return (
    <>
      {t("questions", { count: total })} ·{" "}
      {percent === null ? t("pending") : t("correct", { share: percent / 100 })}
    </>
  );
}
