"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";
import { Button } from "@/ui/Button";
import { type ProgressData, useProgress } from "./use-progress";

/** Reads the learner's progress, then shows what `children` makes of it. */
export function ProgressLoader({
  certificationId,
  children,
}: {
  certificationId: string;
  children: (data: ProgressData, reload: () => void) => ReactNode;
}) {
  const t = useTranslations("ProgressLoader");
  const { data, problem, reload, hasReloaded } = useProgress(certificationId);
  const view = useRef<HTMLDivElement>(null);

  // The button that asked for new data may be gone, and the keyboard focus with it.
  useEffect(() => {
    if ((data || problem) && hasReloaded && document.activeElement === document.body) {
      view.current?.focus();
    }
  }, [data, problem, hasReloaded]);

  return (
    <div ref={view} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {!data && !problem && <p role="status">{t("loading")}</p>}
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t(problem)}</p>
          <Button variant="secondary" onClick={reload}>
            {t("retry")}
          </Button>
        </div>
      )}
      {data && children(data, reload)}
    </div>
  );
}
