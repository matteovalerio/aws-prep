import { getLocale, getTranslations } from "next-intl/server";
import { certifications } from "@/certifications/registry";
import type { ExamInfo } from "@/server/content/exam-info";
import { getTasks } from "@/server/content/tasks";
import { getDatabase } from "@/server/db/client";
import { getOpenSession } from "@/server/study/sessions";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { OpenSession } from "../../session/OpenSession";
import { RefreshIfStale } from "../../session/RefreshIfStale";
import { findStudyAccess } from "../../study-access";
import { TodayView } from "../../today/TodayView";
import { sectionMetadata } from "../SectionPlaceholder";
import { sectionPath } from "../sections";

export const generateMetadata = () => sectionMetadata("today");

export default async function TodayPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const access = await findStudyAccess(cert, sectionPath(cert, "today"));
  if (access.status === "ready") {
    return <Today certificationId={cert} userId={access.user.id} info={access.info} />;
  }
  const t = await getTranslations("TodayPage");
  return (
    <>
      <h1 className="text-title">{t("title")}</h1>
      <Card title={t("notReady.title")}>
        <p className="text-ink-soft">{t("notReady.text")}</p>
        <div>
          <ButtonLink href={`/${cert}`}>{t("openOld")}</ButtonLink>
        </div>
      </Card>
    </>
  );
}

async function Today({
  certificationId,
  userId,
  info,
}: {
  certificationId: string;
  userId: string;
  info: ExamInfo;
}) {
  const t = await getTranslations("TodayPage");
  const db = getDatabase();
  const open = await getOpenSession(db, userId, certificationId);
  const renderId = crypto.randomUUID();
  return (
    <>
      <h1 className="sr-only">{t("title")}</h1>
      <RefreshIfStale
        certificationId={certificationId}
        openSessionId={open?.id}
        renderId={renderId}
      />
      {open && <OpenSession session={open} />}
      <TodayView
        key={certificationId}
        renderId={renderId}
        certificationId={certificationId}
        info={info}
        tasks={await getTasks(db, certificationId, await getLocale())}
        hasOpenSession={open !== null}
        otherCertifications={certifications
          .filter(c => c.id !== certificationId)
          .map(({ id, name }) => ({ id, name }))}
      />
    </>
  );
}
