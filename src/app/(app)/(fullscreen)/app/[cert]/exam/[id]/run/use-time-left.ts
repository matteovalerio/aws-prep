import { useEffect, useRef, useState } from "react";
import type { SessionState } from "@/lib/study/session";

const TICK_MS = 500;
/** How far the two clocks may drift apart before asking the server. */
const MAX_DRIFT_MS = 2000;

/** Seconds until the server submits the exam. It counts down here, with a clock that the
    learner cannot change, and reads the server again when that clock may be wrong: the
    device was asleep, or the page was out of view. */
export function useTimeLeft(
  initialSeconds: number,
  readServer: () => Promise<SessionState>,
): number {
  const [reading, setReading] = useState({ seconds: initialSeconds });
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const latestRead = useRef(readServer);
  useEffect(() => {
    latestRead.current = readServer;
  });

  useEffect(() => {
    const askServer = async () => {
      try {
        const { secondsLeft: seconds } = await latestRead.current();
        setReading({ seconds: seconds ?? 0 });
      } catch {
        // Offline: the countdown goes on from the last reading.
      }
    };
    const deadline = performance.now() + reading.seconds * 1000;
    const clockDifference = () => Date.now() - performance.now();
    let expectedDifference = clockDifference();

    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - performance.now()) / 1000)));
      if (Math.abs(clockDifference() - expectedDifference) > MAX_DRIFT_MS) {
        expectedDifference = clockDifference();
        void askServer();
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void askServer();
    };
    const timer = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", askServer);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", askServer);
    };
  }, [reading]);

  return secondsLeft;
}
