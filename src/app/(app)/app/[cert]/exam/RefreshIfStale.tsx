"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { readOpenSession } from "../../../study-api";

/** Going back in the history shows an old copy of the page: from before an exam started, or
    from when one that has ended was still open. This reads the page again when that happens. */
export function RefreshIfStale({
  certificationId,
  openSessionId,
}: {
  certificationId: string;
  /** The open session the page shows, if any. */
  openSessionId: string | undefined;
}) {
  const router = useRouter();
  useEffect(() => {
    readOpenSession(certificationId).then(
      open => {
        if (open?.id !== openSessionId) router.refresh();
      },
      () => {
        // Offline: the old copy is better than no page.
      },
    );
  }, [router, certificationId, openSessionId]);
  return null;
}
