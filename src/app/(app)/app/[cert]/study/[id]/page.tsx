import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { findSession } from "../../../../find-session";
import { SessionResultPage } from "../../../../result/SessionResultPage";
import { practiceRunPath, sectionPath } from "../../../sections";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SessionResultPage");
  return { title: t("practice") };
}

export default async function PracticeResultPage({
  params,
}: {
  params: Promise<{ cert: string; id: string }>;
}) {
  const { cert, id } = await params;
  const { user, session } = await findSession({ cert, id }, "study");
  if (session.status === "open") redirect(practiceRunPath(cert, id));
  if (session.status === "abandoned") redirect(sectionPath(cert, "study"));
  return <SessionResultPage certificationId={cert} userId={user.id} sessionId={id} />;
}
