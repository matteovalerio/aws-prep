import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { getPageUser } from "@/server/auth/current-user";
import { type ExamInfo, getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { listSessions } from "@/server/study/results";
import { getOpenSession } from "@/server/study/sessions";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { OpenSession } from "../../../session/OpenSession";
import { RefreshIfStale } from "../../../session/RefreshIfStale";
import { sectionMetadata } from "../../SectionPlaceholder";
import { ExamStart } from "./ExamStart";
import { PastExams } from "./PastExams";

export const generateMetadata = () => sectionMetadata("exam");

const RULES = ["timer", "flags", "blank", "quit", "result"] as const;

export default async function ExamPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const t = await getTranslations("ExamPage");
  const user = await getPageUser(await headers());
  const info = user && (await getExamInfo(getDatabase(), cert, await getLocale()));
  return (
    <>
      <header>
        <h1 className="text-title">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">{t("intro")}</p>
      </header>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_20rem] flex-col gap-6 md:basis-130">
          {info ? (
            <Exams certificationId={cert} userId={user.id} info={info} />
          ) : (
            <Card title={user ? t("notReady.title") : t("signedOut.title")}>
              <p className="text-ink-soft">{user ? t("notReady.text") : t("signedOut.text")}</p>
              <div>
                <ButtonLink href={`/${cert}/exam`}>{t("openOld")}</ButtonLink>
              </div>
            </Card>
          )}
        </div>
        <div className="flex-[1_1_17.5rem]">
          <Card title={t("rules.title")}>
            <ul className="flex list-disc flex-col gap-2.5 pl-5 text-compact text-ink-soft">
              {RULES.map(rule => (
                <li key={rule}>{t(`rules.${rule}`)}</li>
              ))}
            </ul>
            <p className="border-t border-line pt-4 text-small text-ink-muted">{t("rules.tip")}</p>
          </Card>
        </div>
      </div>
    </>
  );
}

async function Exams({
  certificationId,
  userId,
  info,
}: {
  certificationId: string;
  userId: string;
  info: ExamInfo;
}) {
  const db = getDatabase();
  // First, because it submits the exam whose time ran out, which then is a past one.
  const open = await getOpenSession(db, userId, certificationId);
  const sessions = await listSessions(db, userId, certificationId);
  const { questions, minutes, mockLengths } = info;
  return (
    <>
      <RefreshIfStale
        certificationId={certificationId}
        openSessionId={open?.id}
        renderId={crypto.randomUUID()}
      />
      {open ? (
        <OpenSession session={open} />
      ) : (
        <ExamStart certificationId={certificationId} format={{ questions, minutes, mockLengths }} />
      )}
      <PastExams
        certificationId={certificationId}
        exams={sessions.filter(session => session.kind === "exam")}
        info={info}
      />
    </>
  );
}
