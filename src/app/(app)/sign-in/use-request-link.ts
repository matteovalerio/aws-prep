import { useState } from "react";
import { type LinkProblem, requestLink } from "./sign-in-link-api";

/** Asks for a sign-in link, one request at a time. */
export function useRequestLink(next: string, onSent: () => void) {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<LinkProblem | null>(null);

  const request = async (email: string) => {
    if (sending) return;
    setSending(true);
    setProblem(null);
    const found = await requestLink(email, next);
    setSending(false);
    setProblem(found);
    if (!found) onSent();
  };

  return { request, sending, problem };
}
