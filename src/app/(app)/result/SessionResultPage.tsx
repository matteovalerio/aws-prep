import { notFound } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import { formatDuration } from "@/i18n/format-duration";
import { examSize } from "@/lib/study/exam-length";
import type { SessionResult } from "@/lib/study/results";
import { getConcepts } from "@/server/content/concepts";
import { type ExamInfo, getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { getSessionResult, listSessions } from "@/server/study/results";
import { LocalDate } from "@/ui/LocalDate";
import { DomainResults } from "./DomainResults";
import { QuestionReview } from "./QuestionReview";
import { ScoreCard } from "./ScoreCard";

/** The result of a completed session, with every question to review. */
export async function SessionResultPage({
  certificationId,
  userId,
  sessionId,
}: {
  certificationId: string;
  userId: string;
  sessionId: string;
}) {
  const db = getDatabase();
  const locale = await getLocale();
  const info = await getExamInfo(db, certificationId, locale);
  if (!info) notFound();
  const result = await getSessionResult(db, userId, sessionId);
  const previous =
    result.kind === "exam" ? await findPreviousExam(userId, certificationId, result) : undefined;
  return (
    <>
      <ResultHeader result={result} info={info} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ScoreCard result={result} info={info} previousPercent={previous?.percent ?? null} />
        <DomainResults results={result.domains} info={info} />
      </div>
      <QuestionReview
        certificationId={certificationId}
        sessionId={sessionId}
        questions={result.questions}
        concepts={await getConcepts(db, certificationId, locale)}
        questionLocale={info.locale}
      />
    </>
  );
}

async function findPreviousExam(
  userId: string,
  certificationId: string,
  { endedAt }: SessionResult,
) {
  const sessions = await listSessions(getDatabase(), userId, certificationId);
  return sessions.find(session => session.kind === "exam" && session.endedAt < endedAt);
}

function ResultHeader({ result, info }: { result: SessionResult; info: ExamInfo }) {
  const t = useTranslations("SessionResultPage");
  const tSize = useTranslations("ExamSize");
  const format = useFormatter();
  const { kind, startedAt, endedAt, total } = result;
  const seconds = (endedAt.getTime() - startedAt.getTime()) / 1000;
  return (
    <header>
      <h1 className="text-title">{kind === "exam" ? t("exam") : t("practice")}</h1>
      <p className="mt-1 text-ink-muted">
        <LocalDate date={endedAt} timeStyle="short" /> ·{" "}
        {kind === "exam" && `${tSize(examSize(total, info))} · `}
        {t("length", { count: total, time: formatDuration(format, seconds) })}
      </p>
    </header>
  );
}
