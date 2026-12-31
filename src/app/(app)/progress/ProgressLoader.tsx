"use client";

import { signInAgain } from "../sign-in-again";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";
import { Button } from "@/ui/Button";
import { type ProgressData, useProgress } from "./use-progress";

/** Reads the learner's progress, then shows what `children` makes of it. */
export function ProgressLoader({
  certificationId,
  version,
  children,
}: {
  certificationId: string;
  /** The data is read again when it changes. */
  version?: string;
  children: (data: ProgressData, reload: () => void) => ReactNode;
}) {
  const t = useTranslations("ProgressLoader");
  const { data, problem, reload } = useProgress(certificationId, version);
  const view = useRef<HTMLDivElement>(null);
  const hasLoaded = useRef(false);

  // The button that asked for new data may be gone, and the keyboard focus with it.
  useEffect(() => {
    if (!data && !problem) return;
    if (hasLoaded.current && document.activeElement === document.body) {
      view.current?.focus({ preventScroll: true });
    }
    hasLoaded.current = true;
  }, [data, problem]);

  return (
    <div ref={view} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {!data && !problem && <p role="status">{t("loading")}</p>}
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>{t.rich(data && problem === "failed" ? "outdated" : problem, signInAgain)}</p>
          <Button variant="secondary" onClick={reload}>
            {t("retry")}
          </Button>
        </div>
      )}
      {data && children(data, reload)}
    </div>
  );
}
