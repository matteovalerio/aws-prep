import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDatabase } from "@/server/db/client";
import { getOpenSession } from "@/server/study/sessions";
import { Card } from "@/ui/Card";
import { OpenSession } from "../../../session/OpenSession";
import { RefreshIfStale } from "../../../session/RefreshIfStale";
import { findStudyAccess } from "../../../study-access";
import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";
import { flashcardsPath, rulesPath } from "../../sections";

export const generateMetadata = () => sectionMetadata("study");

export default async function StudyPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const t = await getTranslations("StudyPage");
  const access = await findStudyAccess(cert);
  const { status } = access;
  const open =
    status === "ready" ? await getOpenSession(getDatabase(), access.user.id, cert) : null;
  return (
    <SectionPlaceholder section="study" oldPath={`/${cert}/practice`}>
      {status === "ready" && <RefreshIfStale certificationId={cert} openSessionId={open?.id} />}
      {open && <OpenSession session={open} />}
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
