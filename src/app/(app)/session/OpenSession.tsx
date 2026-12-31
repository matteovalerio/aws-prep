"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { formatDuration } from "@/i18n/format-duration";
import type { SessionState } from "@/lib/study/session";
import { Button, ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { endSession } from "../study-api";
import { runPath } from "../app/sections";

/** Stands where a session starts while another one is open: there can be only one. */
export function OpenSession({ session }: { session: SessionState }) {
  return session.kind === "exam" ? (
    <OpenExam session={session} />
  ) : (
    <OpenPractice session={session} />
  );
}

function OpenExam({ session }: { session: SessionState }) {
  const t = useTranslations("OpenSession.exam");
  const format = useFormatter();
  return (
    <Card title={t("title")}>
      <p className="text-ink-soft">
        {t("text", {
          answered: session.questions.filter(q => q.answered).length,
          total: session.questions.length,
          time: formatDuration(format, session.secondsLeft ?? 0),
        })}
      </p>
      <div>
        <ButtonLink href={runPath(session)}>{t("resume")}</ButtonLink>
      </div>
    </Card>
  );
}

function OpenPractice({ session }: { session: SessionState }) {
  const t = useTranslations("OpenSession.practice");
  const router = useRouter();
  const [ending, setEnding] = useState(false);
  const [failed, setFailed] = useState(false);

  const end = async () => {
    setEnding(true);
    setFailed(false);
    try {
      await endSession(session.id, "submit");
      router.refresh();
    } catch {
      setEnding(false);
      setFailed(true);
    }
  };

  return (
    <Card title={t("title")}>
      <p className="text-ink-soft">
        {t("text", {
          answered: session.questions.filter(q => q.answered).length,
          total: session.questions.length,
        })}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <ButtonLink href={runPath(session)}>{t("resume")}</ButtonLink>
        <Button variant="neutral" onClick={end} disabled={ending}>
          {t("end")}
        </Button>
        <p role="alert" className="text-small text-on-warning-soft empty:hidden">
          {failed && t("failed")}
        </p>
      </div>
    </Card>
  );
}
