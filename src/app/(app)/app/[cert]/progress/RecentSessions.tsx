import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { examSize } from "@/lib/study/exam-length";
import type { SessionSummary } from "@/lib/study/results";
import type { ExamInfo } from "@/server/content/exam-info";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { SessionRow } from "../../../result/SessionRow";

const PAGE = 5;

export function RecentSessions({
  certificationId,
  sessions,
  info,
}: {
  certificationId: string;
  /** From the latest. */
  sessions: SessionSummary[];
  info: ExamInfo;
}) {
  const t = useTranslations("RecentSessions");
  const tSize = useTranslations("ExamSize");
  const [shown, setShown] = useState(PAGE);
  const list = useRef<HTMLUListElement>(null);

  const showMore = () => {
    flushSync(() => setShown(shown + PAGE));
    // The button may be gone: the reading goes on from the first new session.
    list.current?.querySelectorAll("a")[shown]?.focus();
  };

  return (
    <Card title={t("title")}>
      <ul ref={list}>
        {sessions.slice(0, shown).map(session => (
          <SessionRow
            key={session.id}
            certificationId={certificationId}
            session={session}
            passMark={info.passMark}
          >
            {session.kind === "exam"
              ? t("exam", { size: tSize(examSize(session.total, info)) })
              : t("practice")}{" "}
            · {t("questions", { count: session.total })}
          </SessionRow>
        ))}
      </ul>
      {sessions.length > shown && (
        <div>
          <Button variant="secondary" onClick={showMore}>
            {t("showMore")}
          </Button>
        </div>
      )}
      <p className="text-small text-ink-muted">{t("oldApp")}</p>
    </Card>
  );
}
