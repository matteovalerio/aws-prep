import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { flashcardsPath } from "../../../../../app/sections";
import { requireStudyAccess } from "../../../../../study-access";
import { FlashcardRun } from "./FlashcardRun";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("FlashcardsPage");
  return { title: t("title") };
}

export default async function FlashcardsPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const { info } = await requireStudyAccess(cert, flashcardsPath(cert));
  return <FlashcardRun certificationId={cert} domains={info.domains} cardLocale={info.locale} />;
}
