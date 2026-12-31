"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/ui/Button";
import { useStartPractice } from "../../../session/use-start-practice";

/** Starts a practice session on every mistake still to master. */
export function ReviewMistakes({ certificationId }: { certificationId: string }) {
  const t = useTranslations("StudyCards.mistakes");
  const { start, starting, dialog } = useStartPractice();
  return (
    <div>
      <Button
        variant="secondary"
        aria-disabled={starting}
        onClick={() => start({ kind: "mistakes", certificationId })}
      >
        {starting ? t("starting") : t("open")}
      </Button>
      {dialog}
    </div>
  );
}
