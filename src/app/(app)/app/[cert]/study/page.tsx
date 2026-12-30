import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card } from "@/ui/Card";
import { findStudyAccess } from "../../../study-access";
import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";
import { flashcardsPath, rulesPath } from "../../sections";

export const generateMetadata = () => sectionMetadata("study");

export default async function StudyPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const t = await getTranslations("StudyPage");
  const { status } = await findStudyAccess(cert);
  return (
    <SectionPlaceholder section="study" oldPath={`/${cert}/practice`}>
      <Card title={t("title")}>
        {status === "ready" ? (
          <ul className="flex flex-col gap-1">
            <li>
              <Link href={flashcardsPath(cert)} className="inline-flex min-h-11 items-center">
                {t("flashcards")}
              </Link>
            </li>
            <li>
              <Link href={rulesPath(cert)} className="inline-flex min-h-11 items-center">
                {t("rules")}
              </Link>
            </li>
          </ul>
        ) : (
          <p className="text-ink-soft">{t(status)}</p>
        )}
      </Card>
    </SectionPlaceholder>
  );
}
