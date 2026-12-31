export type LinkProblem = "invalidEmail" | "tooMany" | "unavailable" | "failed";

/** Longer than the server waits for the email service. */
const TIMEOUT_MS = 15_000;

const PROBLEMS: Record<number, LinkProblem> = {
  400: "invalidEmail",
  429: "tooMany",
  503: "unavailable",
};

/** Sends the email with the link that signs in and opens `next`. Null when it worked. */
export async function requestLink(email: string, next: string): Promise<LinkProblem | null> {
  try {
    const response = await fetch("/api/auth/sign-in/magic-link", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, callbackURL: next }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? null : (PROBLEMS[response.status] ?? "failed");
  } catch {
    return "failed";
  }
}
