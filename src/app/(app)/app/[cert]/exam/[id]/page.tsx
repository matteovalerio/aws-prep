import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { formatDuration } from "@/i18n/format-duration";
import { examSize } from "@/lib/study/exam-length";
import type { SessionResult } from "@/lib/study/results";
import { type ExamInfo, getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { getSessionResult } from "@/server/study/results";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { LocalDate } from "@/ui/LocalDate";
import { Tag } from "@/ui/Tag";
import { findExam } from "../../../../find-exam";
import { examRunPath, sectionPath } from "../../../sections";
import { DomainResults } from "./DomainResults";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ExamResultPage");
  return { title: t("title") };
}

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ cert: string; id: string }>;
}) {
  const { cert, id } = await params;
  const { user, session } = await findExam({ cert, id });
  if (session.status === "open") redirect(examRunPath(cert, id));
  if (session.status === "abandoned") redirect(sectionPath(cert, "exam"));

  const db = getDatabase();
  const info = await getExamInfo(db, cert, await getLocale());
  if (!info) notFound();
  return <ExamResult result={await getSessionResult(db, user.id, id)} info={info} />;
}

function ExamResult({ result, info }: { result: SessionResult; info: ExamInfo }) {
  const t = useTranslations("ExamResultPage");
  const tSize = useTranslations("ExamSize");
  const format = useFormatter();
  const { startedAt, endedAt, total, domains } = result;
  const seconds = (endedAt.getTime() - startedAt.getTime()) / 1000;
  return (
    <>
      <header>
        <h1 className="text-title">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">
          <LocalDate date={endedAt} timeStyle="short" /> · {tSize(examSize(total, info))} ·{" "}
          {t("length", { count: total, time: formatDuration(format, seconds) })}
        </p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ScoreCard result={result} info={info} />
        <DomainResults results={domains} info={info} />
      </div>
    </>
  );
}

function ScoreCard({ result, info }: { result: SessionResult; info: ExamInfo }) {
  const t = useTranslations("ExamResultPage");
  const { percent, correct, total, passMark, certificationId } = result;
  return (
    <Card title={t("score")}>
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
      <p className="text-ink-soft">{t("summary", { correct, total, share: passMark / 100 })}</p>
      <p lang={info.scoringNoteLocale} className="text-small text-ink-muted">
        {info.scoringNote}
      </p>
      <div>
        <ButtonLink href={sectionPath(certificationId, "exam")}>{t("newExam")}</ButtonLink>
      </div>
    </Card>
  );
}
