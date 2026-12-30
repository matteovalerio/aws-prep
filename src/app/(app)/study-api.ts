import type {
  EndAction,
  QuestionUpdate,
  SessionQuestion,
  SessionRequest,
  SessionState,
} from "@/lib/study/session";

/* Calls to /api/study-sessions from the browser: see docs/sessioni.md. */

const TIMEOUT_MS = 15_000;
const URL = "/api/study-sessions";

/** The server refused. Without a connection, `fetch` throws its own errors. */
export class StudyApiError extends Error {
  constructor(readonly status: number) {
    super(`Study API answered ${status}`);
  }
}

/** The session no longer allows it: it ended, or another one is open. */
export const isConflict = (error: unknown): boolean =>
  error instanceof StudyApiError && error.status === 409;

/** The access expired while the page was open. */
export const isSignedOut = (error: unknown): boolean =>
  error instanceof StudyApiError && error.status === 401;

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(URL + path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new StudyApiError(response.status);
  return response.json();
}

export const startSession = (request: SessionRequest) => call<SessionState>("POST", "", request);

export const readSession = (id: string) => call<SessionState>("GET", `/${id}`);

/** The session to resume, or null. */
export const readOpenSession = (certificationId: string) =>
  call<SessionState | null>("GET", `/current?${new URLSearchParams({ certificationId })}`);

export const readQuestion = (id: string, position: number) =>
  call<SessionQuestion>("GET", `/${id}/questions/${position}`);

export const updateQuestion = (id: string, position: number, update: QuestionUpdate) =>
  call<SessionQuestion>("PATCH", `/${id}/questions/${position}`, update);

export const endSession = (id: string, action: EndAction) =>
  call<SessionState>("POST", `/${id}/end`, { action });
