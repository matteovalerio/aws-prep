"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { examMinutes, examSize } from "@/lib/study/exam-length";
import type { ExamFormat } from "@/types";
import { Button } from "@/ui/Button";
import { isConflict, startSession } from "../../../study-api";
import { examRunPath } from "../../sections";

/** Chooses how long the mock exam is and starts it. */
export function ExamStart({
  certificationId,
  format,
}: {
  certificationId: string;
  format: Pick<ExamFormat, "questions" | "minutes" | "mockLengths">;
}) {
  const t = useTranslations("ExamStart");
  const tSize = useTranslations("ExamSize");
  const router = useRouter();
  const [length, setLength] = useState(Math.max(...format.mockLengths));
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState(false);

  const start = async () => {
    setStarting(true);
    setFailed(false);
    try {
      const { id } = await startSession({ kind: "exam", certificationId, length });
      router.push(examRunPath(certificationId, id));
    } catch (error) {
      setStarting(false);
      // Another session is open, perhaps in another tab: the page shows it.
      if (isConflict(error)) router.refresh();
      else setFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-semibold">{t("choose")}</legend>
        {format.mockLengths.map(option => {
          const size = examSize(option, format);
          return (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-4 rounded-panel border border-line-strong bg-surface px-5 py-4 has-checked:border-accent-line has-checked:bg-accent-soft has-checked:inset-ring-1 has-checked:inset-ring-accent-line"
            >
              <input
                type="radio"
                name="length"
                checked={option === length}
                onChange={() => setLength(option)}
                className="size-5 shrink-0"
              />
              <span>
                <strong>{tSize(size)}</strong>
                {size === "full" && (
                  <span className="ml-2 text-caption font-semibold text-on-accent-soft">
                    {t("recommended")}
                  </span>
                )}
                <span className="block text-compact text-ink-soft">
                  {t(`details.${size}`, {
                    questions: option,
                    minutes: examMinutes(option, format),
                  })}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={start} disabled={starting}>
          {starting ? t("starting") : t("start")}
        </Button>
        <p role="alert" className="text-small text-on-warning-soft empty:hidden">
          {failed && t("failed")}
        </p>
      </div>
    </div>
  );
}
