import { type ReactNode, useCallback, useEffect, useState } from "react";
import type { SessionState } from "@/lib/study/session";
import { Button } from "@/ui/Button";

/** Reads the session from the browser and not from the page: going back in the history shows
    an old copy of the page, with the time and the answers of when it was opened. */
export function useOpenSession({
  texts,
  open,
  onEnded,
}: {
  texts: (key: "loading" | "failed" | "retry") => string;
  /** Must stay the same between renders, like `onEnded`. */
  open: () => Promise<SessionState>;
  onEnded: () => void;
}): { session: SessionState | null /** What to show until it arrives. */; waiting: ReactNode } {
  const [session, setSession] = useState<SessionState | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    open().then(
      state => (state.status === "open" ? setSession(state) : onEnded()),
      () => setFailed(true),
    );
  }, [open, onEnded]);
  useEffect(load, [load]);

  const waiting = (
    <main className="mx-auto flex max-w-page flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <p role="status">{failed ? texts("failed") : texts("loading")}</p>
      {failed && (
        <Button
          onClick={() => {
            setFailed(false);
            load();
          }}
        >
          {texts("retry")}
        </Button>
      )}
    </main>
  );
  return { session, waiting };
}
