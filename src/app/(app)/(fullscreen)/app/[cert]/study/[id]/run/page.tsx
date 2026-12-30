import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getExamInfo } from "@/server/content/exam-info";
import { getTasks } from "@/server/content/tasks";
import { getDatabase } from "@/server/db/client";
import { practicePath } from "../../../../../../app/sections";
import { findSession } from "../../../../../../find-session";
import { PracticeRun } from "./PracticeRun";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PracticeRunPage");
  return { title: t("title"), robots: { index: false } };
}

export default async function PracticeRunPage({
  params,
}: {
  params: Promise<{ cert: string; id: string }>;
}) {
  const { cert, id } = await params;
  const { session } = await findSession({ cert, id }, "study");
  if (session.status !== "open") redirect(practicePath(cert, id));

  const db = getDatabase();
  const locale = await getLocale();
  const info = await getExamInfo(db, cert, locale);
  if (!info) notFound();
  return (
    <PracticeRun
      certificationId={cert}
      sessionId={id}
      domains={info.domains}
      tasks={await getTasks(db, cert, locale)}
      questionLocale={info.locale}
    />
  );
}
