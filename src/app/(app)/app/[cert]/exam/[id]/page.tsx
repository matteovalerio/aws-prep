import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { findSession } from "../../../../find-session";
import { SessionResultPage } from "../../../../result/SessionResultPage";
import { examRunPath, sectionPath } from "../../../sections";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SessionResultPage");
  return { title: t("exam") };
}

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ cert: string; id: string }>;
}) {
  const { cert, id } = await params;
  const { user, session } = await findSession({ cert, id }, "exam");
  if (session.status === "open") redirect(examRunPath(cert, id));
  if (session.status === "abandoned") redirect(sectionPath(cert, "exam"));
  return <SessionResultPage certificationId={cert} userId={user.id} sessionId={id} />;
}
