import { getLocale, getTranslations } from "next-intl/server";
import { getTasks } from "@/server/content/tasks";
import { getDatabase } from "@/server/db/client";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { findStudyAccess } from "../../../study-access";
import { sectionMetadata } from "../../SectionPlaceholder";
import { ProgressView } from "./ProgressView";

export const generateMetadata = () => sectionMetadata("progress");

export default async function ProgressPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const t = await getTranslations("ProgressPage");
  const access = await findStudyAccess(cert);
  return (
    <>
      <header>
        <h1 className="text-title">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">{t("intro")}</p>
      </header>
      {access.status === "ready" ? (
        <ProgressView
          certificationId={cert}
          info={access.info}
          tasks={await getTasks(getDatabase(), cert, await getLocale())}
        />
      ) : (
        <Card title={t(`${access.status}.title`)}>
          <p className="text-ink-soft">{t(`${access.status}.text`)}</p>
          <div>
            <ButtonLink href={`/${cert}`}>{t("openOld")}</ButtonLink>
          </div>
        </Card>
      )}
    </>
  );
}
