import { useTranslations } from "next-intl";
import type { SessionResult } from "@/lib/study/results";
import { questionsToReview } from "@/lib/study/review";
import type { ExamInfo } from "@/server/content/exam-info";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Tag } from "@/ui/Tag";
import { sectionPath } from "../app/sections";
import { PracticeMistakes } from "./PracticeMistakes";

export function ScoreCard({
  result,
  info,
  previousPercent,
}: {
  result: SessionResult;
  info: ExamInfo;
  /** Of the mock exam before this one. */
  previousPercent: number | null;
}) {
  const t = useTranslations("ScoreCard");
  const { percent, correct, total, passMark, certificationId, kind, id } = result;
  const missed = questionsToReview(result.questions, "wrong").length;
  return (
    <Card title={t("title")}>
      {percent === null ? (
        <p>{t("pending")}</p>
      ) : (
        <p className="flex flex-wrap items-center gap-3">
          <span className="font-display text-figure font-bold">
            {t("percent", { share: percent / 100 })}
          </span>
          <Tag tone={percent >= passMark ? "success" : "warning"}>
            {percent >= passMark ? t("reached") : t("below")}
          </Tag>
        </p>
      )}
      <p className="text-ink-soft">
        {t("summary", { correct, total, share: passMark / 100 })}{" "}
        {previousPercent !== null && t("previous", { share: previousPercent / 100 })}
      </p>
      <p lang={info.scoringNoteLocale} className="text-small text-ink-muted">
        {info.scoringNote}
      </p>
      <div className="flex flex-wrap gap-3">
        {missed > 0 && (
          <PracticeMistakes certificationId={certificationId} sessionId={id} count={missed} />
        )}
        <ButtonLink
          variant={missed > 0 ? "neutral" : "primary"}
          href={sectionPath(certificationId, kind === "exam" ? "exam" : "study")}
        >
          {kind === "exam" ? t("newExam") : t("newPractice")}
        </ButtonLink>
      </div>
    </Card>
  );
}
