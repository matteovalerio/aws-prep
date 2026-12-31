"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { readOpenSession } from "../study-api";

/** The pages already shown, by `renderId`. */
const shown = new Set<string>();

/** Going back in the history shows an old copy of the page: from before a session started,
    or with the numbers of before it ended. This reads the page again when that happens. */
export function RefreshIfStale({
  certificationId,
  openSessionId,
  renderId,
}: {
  certificationId: string;
  /** The open session the page shows, if any. */
  openSessionId: string | undefined;
  /** Different every time the server renders the page. */
  renderId: string;
}) {
  const router = useRouter();
  useEffect(() => {
    const isOldCopy = shown.has(renderId);
    shown.add(renderId);
    readOpenSession(certificationId).then(
      open => {
        if (isOldCopy || open?.id !== openSessionId) router.refresh();
      },
      () => {
        // Offline: the old copy is better than no page.
      },
    );
  }, [router, certificationId, openSessionId, renderId]);
  return null;
}
