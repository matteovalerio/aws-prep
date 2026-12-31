import type { Preferences } from "@/lib/preferences";
import type { CardContent, CardRating, CardReview, CardsToStudy } from "@/lib/study/flashcards";
import type { StudyProgress } from "@/lib/study/progress";
import type { QuestionReport } from "@/lib/study/question-reports";
import type { SessionSummary } from "@/lib/study/results";
import type { Rule } from "@/lib/study/rules";
import type {
  EndAction,
  QuestionUpdate,
  SessionQuestion,
  SessionRequest,
  SessionState,
} from "@/lib/study/session";

/* Calls to the study APIs from the browser: see docs/sessioni.md. */

const TIMEOUT_MS = 15_000;
const SESSIONS = "/api/study-sessions";

/** The server refused. Without a connection, `fetch` throws its own errors. */
export class StudyApiError extends Error {
  constructor(
    readonly status: number,
    /** What was wrong with the request, when the server says it. */
    readonly issues: string[] = [],
  ) {
    super(`Study API answered ${status}`);
  }
}

/** The session no longer allows it: it ended, or another one is open. */
export const isConflict = (error: unknown): boolean =>
  error instanceof StudyApiError && error.status === 409;

/** What was asked for is not there any more. */
export const isGone = (error: unknown): boolean =>
  error instanceof StudyApiError && error.status === 404;

/** The access expired while the page was open. */
export const isSignedOut = (error: unknown): boolean =>
  error instanceof StudyApiError && error.status === 401;

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new StudyApiError(response.status, await readIssues(response));
  return response.json();
}

async function readIssues(response: Response): Promise<string[]> {
  const body = await response.json().catch(() => null);
  return (body?.issues ?? []).map((issue: { code: string }) => issue.code);
}

export const startSession = (request: SessionRequest) =>
  call<SessionState>("POST", SESSIONS, request);

export const readSession = (id: string) => call<SessionState>("GET", `${SESSIONS}/${id}`);

/** The session to resume, or null. */
export const readOpenSession = (certificationId: string) =>
  call<SessionState | null>(
    "GET",
    `${SESSIONS}/current?${new URLSearchParams({ certificationId })}`,
  );

export const readQuestion = (id: string, position: number) =>
  call<SessionQuestion>("GET", `${SESSIONS}/${id}/questions/${position}`);

export const updateQuestion = (id: string, position: number, update: QuestionUpdate) =>
  call<SessionQuestion>("PATCH", `${SESSIONS}/${id}/questions/${position}`, update);

export const reportQuestion = (id: string, position: number, report: QuestionReport) =>
  call<{ id: string }>("POST", `${SESSIONS}/${id}/questions/${position}/reports`, report);

export const endSession = (id: string, action: EndAction) =>
  call<SessionState>("POST", `${SESSIONS}/${id}/end`, { action });

/** What the browser needs of a flashcard: its dates arrive as text, and nobody reads them. */
export type BrowserCard = CardContent & { review: Pick<CardReview, "box" | "reps"> | null };

export type BrowserCards = Omit<CardsToStudy, "cards"> & { cards: BrowserCard[] };

export async function readCards(certificationId: string, ahead: boolean): Promise<BrowserCards> {
  const query = new URLSearchParams({ certificationId, ahead: String(ahead) });
  const found = await call<BrowserCards>("GET", `/api/flashcards?${query}`);
  return { ...found, nextDueAt: found.nextDueAt && new Date(found.nextDueAt) };
}

export const rateCard = (rating: CardRating) =>
  call<Pick<CardReview, "box" | "reps">>("POST", "/api/flashcards/ratings", rating);

export const readRules = (certificationId: string, search: string, domain: string | null) =>
  call<Rule[]>(
    "GET",
    `/api/rules?${new URLSearchParams({ certificationId, search, ...(domain && { domain }) })}`,
  );

/** Null removes it. */
export const saveExamDate = (certificationId: string, day: string | null) =>
  call<Preferences>("PATCH", "/api/preferences", { examDates: { [certificationId]: day } });

export const readProgress = (certificationId: string) => {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return call<StudyProgress>(
    "GET",
    `/api/progress?${new URLSearchParams({ certificationId, timeZone })}`,
  );
};

/** The completed ones, from the latest. */
export async function readSessions(certificationId: string): Promise<SessionSummary[]> {
  const sessions = await call<SessionSummary[]>(
    "GET",
    `${SESSIONS}?${new URLSearchParams({ certificationId })}`,
  );
  return sessions.map(session => ({
    ...session,
    startedAt: new Date(session.startedAt),
    endedAt: new Date(session.endedAt),
  }));
}
