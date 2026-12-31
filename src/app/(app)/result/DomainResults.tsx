import { useTranslations } from "next-intl";
import type { SessionResult } from "@/lib/study/results";
import type { ExamInfo } from "@/server/content/exam-info";
import { Card } from "@/ui/Card";

/** The score of each domain next to the percentage to aim for. */
export function DomainResults({
  results,
  info: { domains, passMark },
}: {
  results: Pick<SessionResult["domains"][number], "key" | "percent" | "correct" | "total">[];
  info: ExamInfo;
}) {
  const t = useTranslations("DomainResults");
  return (
    <Card title={t("title")}>
      <ul className="flex flex-col gap-5">
        {results.map(({ key, percent, correct, total }) => {
          const domain = domains.find(d => d.key === key);
          return (
            <li key={key} className="flex flex-col gap-2">
              <span className="flex flex-wrap justify-between gap-x-4">
                <span>
                  <strong className="font-semibold">{domain?.label ?? key}</strong>{" "}
                  {domain && (
                    <span className="text-ink-muted">
                      {t("weight", { share: domain.weight / 100 })}
                    </span>
                  )}
                </span>
                <span>
                  {percent !== null && <strong>{t("percent", { share: percent / 100 })}</strong>}{" "}
                  <span className="text-small text-ink-muted">
                    {total === 0 ? t("none") : t("count", { correct, total })}
                  </span>
                </span>
              </span>
              <Bar percent={percent ?? 0} target={passMark} />
            </li>
          );
        })}
      </ul>
      <p className="text-small text-ink-muted">{t("legend", { share: passMark / 100 })}</p>
    </Card>
  );
}

/** The numbers next to it say the same to those who cannot see it. */
function Bar({ percent, target }: { percent: number; target: number }) {
  const color = percent >= target ? "bg-accent" : "bg-warning";
  return (
    <span aria-hidden="true" className="relative block h-3 rounded-full bg-surface-muted">
      <span className={`block h-3 rounded-full ${color}`} style={{ width: `${percent}%` }} />
      <span className="absolute -top-1 h-5 w-0.5 bg-ink-soft" style={{ left: `${target}%` }} />
    </span>
  );
}
