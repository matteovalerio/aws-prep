import { useEffect, useState } from "react";

/** Counts down from `seconds` to zero. It reads the clock, because browsers slow down the
    timers of a tab in the background, as when looking for the email. */
export function useCountdown(seconds: number) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(seconds);

  useEffect(() => {
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  const restart = () => {
    setEndsAt(Date.now() + seconds * 1000);
    setSecondsLeft(seconds);
  };

  return { secondsLeft, restart };
}
