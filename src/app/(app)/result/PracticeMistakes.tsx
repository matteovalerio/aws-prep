"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/ui/Button";
import { useStartPractice } from "../session/use-start-practice";

/** Starts a practice session on the questions missed in this one. */
export function PracticeMistakes({
  certificationId,
  sessionId,
  count,
}: {
  certificationId: string;
  sessionId: string;
  count: number;
}) {
  const t = useTranslations("PracticeMistakes");
  const { start, starting, dialog } = useStartPractice();
  return (
    <>
      <Button
        aria-disabled={starting}
        onClick={() => start({ kind: "mistakes", certificationId, session: sessionId })}
      >
        {starting ? t("starting") : t("start", { count })}
      </Button>
      {dialog}
    </>
  );
}
