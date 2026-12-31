import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getConcepts } from "@/server/content/concepts";
import type { ExamInfo } from "@/server/content/exam-info";
import { getTasks } from "@/server/content/tasks";
import { getDatabase } from "@/server/db/client";
import { getProgress } from "@/server/study/progress";
import { getOpenSession } from "@/server/study/sessions";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { OpenSession } from "../../../session/OpenSession";
import { RefreshIfStale } from "../../../session/RefreshIfStale";
import { findStudyAccess } from "../../../study-access";
import { sectionMetadata } from "../../SectionPlaceholder";
import { sectionPath } from "../../sections";
import { FreePractice } from "./FreePractice";
import { FlashcardsCard, MistakesCard, RulesCard } from "./StudyCards";
import { WeakConcepts } from "./WeakConcepts";

export const generateMetadata = () => sectionMetadata("study");

export default async function StudyPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const t = await getTranslations("StudyPage");
  const access = await findStudyAccess(cert, sectionPath(cert, "study"));
  return (
    <>
      <header>
        <h1 className="text-title">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">{t("intro")}</p>
        {access.status === "ready" && (
          <p className="text-ink-muted">
            {t.rich("whereToStart", {
              today: chunks => <Link href={sectionPath(cert, "today")}>{chunks}</Link>,
            })}
          </p>
        )}
      </header>
      {access.status === "ready" ? (
        <StudyModes certificationId={cert} userId={access.user.id} info={access.info} />
      ) : (
        <Card title={t("notReady.title")}>
          <p className="text-ink-soft">{t("notReady.text")}</p>
          <div>
            <ButtonLink href={`/${cert}/practice`}>{t("openOld")}</ButtonLink>
          </div>
        </Card>
      )}
    </>
  );
}

async function StudyModes({
  certificationId,
  userId,
  info,
}: {
  certificationId: string;
  userId: string;
  info: ExamInfo;
}) {
  const db = getDatabase();
  const locale = await getLocale();
  const open = await getOpenSession(db, userId, certificationId);
  // The time zone only matters to the daily numbers, which this page does not show.
  const progress = await getProgress(db, userId, certificationId, "UTC");
  const tasks = await getTasks(db, certificationId, locale);
  const concepts = await getConcepts(db, certificationId, locale);

  const inDomain = new Map(progress.domains.map(d => [d.key, d.questions]));
  const inTask = new Map(progress.tasks.map(t => [t.code, t.questions]));
  return (
    <>
      <RefreshIfStale
        certificationId={certificationId}
        openSessionId={open?.id}
        renderId={crypto.randomUUID()}
      />
      {open && <OpenSession session={open} />}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <FreePractice
          certificationId={certificationId}
          domains={info.domains.map(d => ({ ...d, questions: inDomain.get(d.key) ?? 0 }))}
          tasks={tasks.map(t => ({ ...t, questions: inTask.get(t.code) ?? 0 }))}
        />
        <div className="flex flex-col gap-4">
          <MistakesCard certificationId={certificationId} count={progress.mistakes} />
          <FlashcardsCard certificationId={certificationId} due={progress.dueCards} />
          <RulesCard certificationId={certificationId} />
        </div>
      </div>
      <WeakConcepts
        certificationId={certificationId}
        concepts={progress.weakestConcepts.flatMap(({ id, percent, questions }) => {
          const label = concepts.find(concept => concept.id === id)?.label;
          return label && percent !== null && percent < 100
            ? [{ id, label, percent, questions }]
            : [];
        })}
        passMark={info.passMark}
      />
    </>
  );
}
