import { useCallback, useState } from "react";
import type { EndAction } from "@/lib/study/session";
import { endSession } from "../../../../../../study-api";

/** Ends the exam, after asking to confirm. */
export function useExamEnd({
  sessionId,
  saveAll,
  onSubmitted,
  onQuit,
}: {
  sessionId: string;
  saveAll: () => Promise<boolean>;
  onSubmitted: () => void;
  onQuit: () => void;
}) {
  const [asking, setAsking] = useState<EndAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = useCallback(async () => {
    if (!(await saveAll())) throw new Error("Some answers are not saved");
    await endSession(sessionId, "submit");
    onSubmitted();
  }, [saveAll, sessionId, onSubmitted]);

  const quit = async () => {
    await endSession(sessionId, "quit");
    onQuit();
  };

  return {
    /** What the learner has to confirm. */
    asking,
    ask(action: EndAction | null) {
      setFailed(false);
      setAsking(action);
    },
    async confirm(action: EndAction) {
      setBusy(true);
      setFailed(false);
      try {
        await (action === "submit" ? submit() : quit());
      } catch {
        setBusy(false);
        setFailed(true);
      }
    },
    busy,
    failed,
    /** Without asking, for when time is up. Fails if the server cannot be reached. */
    submit,
  };
}
