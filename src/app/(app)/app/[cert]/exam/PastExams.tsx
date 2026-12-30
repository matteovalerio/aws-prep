import Link from "next/link";
import { useTranslations } from "next-intl";
import { examSize } from "@/lib/study/exam-length";
import type { SessionSummary } from "@/lib/study/results";
import type { ExamInfo } from "@/server/content/exam-info";
import { Card } from "@/ui/Card";
import { LocalDate } from "@/ui/LocalDate";
import { examPath } from "../../sections";

export function PastExams({
  certificationId,
  exams,
  info,
}: {
  certificationId: string;
  exams: SessionSummary[];
  info: ExamInfo;
}) {
  const t = useTranslations("PastExams");
  const tSize = useTranslations("ExamSize");
  return (
    <Card title={t("title")}>
      {exams.length === 0 ? (
        <p className="text-ink-soft">{t("empty")}</p>
      ) : (
        <ul>
          {exams.map(({ id, endedAt, total, percent }) => (
            <li
              key={id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3"
            >
              <span className="flex-[1_1_12rem]">
                <LocalDate date={endedAt} /> · {tSize(examSize(total, info))}
              </span>
              <Score percent={percent} passMark={info.passMark} />
              <Link
                href={examPath(certificationId, id)}
                className="inline-flex min-h-11 items-center font-semibold"
              >
                {t("open")}
                <span className="sr-only">
                  {" "}
                  <LocalDate date={endedAt} timeStyle="short" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="text-small text-ink-muted">
        {t("reference", { share: info.passMark / 100 })}{" "}
        <span lang={info.scoringNoteLocale}>{info.scoringNote}</span>
      </p>
    </Card>
  );
}

function Score({ percent, passMark }: { percent: number | null; passMark: number }) {
  const t = useTranslations("PastExams");
  if (percent === null) return <span className="text-ink-muted">{t("pending")}</span>;
  return (
    <strong className={percent >= passMark ? "text-on-success-soft" : "text-on-warning-soft"}>
      {t("score", { share: percent / 100 })}
    </strong>
  );
}
