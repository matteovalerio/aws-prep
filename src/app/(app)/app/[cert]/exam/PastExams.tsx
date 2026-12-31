import { useTranslations } from "next-intl";
import { examSize } from "@/lib/study/exam-length";
import type { SessionSummary } from "@/lib/study/results";
import type { ExamInfo } from "@/server/content/exam-info";
import { Card } from "@/ui/Card";
import { SessionRow } from "../../../result/SessionRow";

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
          {exams.map(exam => (
            <SessionRow
              key={exam.id}
              certificationId={certificationId}
              session={exam}
              passMark={info.passMark}
            >
              {tSize(examSize(exam.total, info))}
            </SessionRow>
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
