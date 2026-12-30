import { useEffect, useState } from "react";
import { readSession } from "../../../../../../study-api";

/** Seconds until the server submits the exam. It counts down here, and asks the server
    again when the page is back in view, because the device may have been asleep. */
export function useTimeLeft(
  sessionId: string,
  initialSeconds: number,
  onEnded: () => void,
): number {
  const [reading, setReading] = useState({ seconds: initialSeconds });
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    const deadline = Date.now() + reading.seconds * 1000;
    const timer = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 500);
    return () => clearInterval(timer);
  }, [reading]);

  useEffect(() => {
    const askServer = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const { status, secondsLeft: seconds } = await readSession(sessionId);
        if (status === "open") setReading({ seconds: seconds ?? 0 });
        else onEnded();
      } catch {
        // Offline: the countdown started here is still right.
      }
    };
    document.addEventListener("visibilitychange", askServer);
    return () => document.removeEventListener("visibilitychange", askServer);
  }, [sessionId, onEnded]);

  return secondsLeft;
}
