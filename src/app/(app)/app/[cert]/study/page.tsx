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
  return (
    <SectionPlaceholder section="study" oldPath={`/${cert}/practice`}>
      {(await findStudyAccess(cert)) && (
        <Card title={t("ready")}>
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
        </Card>
      )}
    </SectionPlaceholder>
  );
}
