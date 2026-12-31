import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { examSize } from "@/lib/study/exam-length";
import { getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { examPath } from "../../../../../../app/sections";
import { findSession } from "../../../../../../find-session";
import { ExamRun } from "./ExamRun";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ExamRunPage");
  return { title: t("title"), robots: { index: false } };
}

export default async function ExamRunPage({
  params,
}: {
  params: Promise<{ cert: string; id: string }>;
}) {
  const { cert, id } = await params;
  const { session } = await findSession({ cert, id }, "exam");
  if (session.status !== "open") redirect(examPath(cert, id));

  const info = await getExamInfo(getDatabase(), cert, await getLocale());
  if (!info) notFound();
  return (
    <ExamRun
      certificationId={cert}
      sessionId={id}
      size={examSize(session.questions.length, info)}
      questionLocale={info.locale}
    />
  );
}
