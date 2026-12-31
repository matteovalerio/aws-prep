import "server-only";
import { and, asc, eq, isNotNull, lte, sql } from "drizzle-orm";
import { getQuestionType } from "@/lib/question-types";
import { chooseQuestions } from "@/lib/study/choose-questions";
import type { EndAction, SessionRequest, SessionState, SessionStatus } from "@/lib/study/session";
import { isRight } from "@/lib/study/score";
import { shuffle } from "@/lib/utils";
import { ApiError } from "../api";
import { certification, domain, studySession, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";
import { finalScore, readHistory, readSessionHistory } from "./history";
import { type PoolQuestion, readQuestionPool } from "./question-pool";

type Certification = typeof certification.$inferSelect;
export type StudySession = typeof studySession.$inferSelect;

/** Rejects the request if the learner still has an open session of that certification. */
export async function createSession(
  db: Database,
  userId: string,
  request: SessionRequest,
  now = new Date(),
): Promise<SessionState> {
  return db.transaction(async tx => {
    await submitExpiredExams(tx, userId, now);
    const cert = await findCertification(tx, request.certificationId);
    if (request.kind === "exam" && !cert.mockLengths.includes(request.length)) {
      throw new ApiError("invalid_input", [{ path: "length", code: "not_offered" }]);
    }

    const chosen = chooseQuestions(
      request,
      await readQuestionPool(tx, cert.id),
      await readDomains(tx, cert.id),
      request.kind === "mistakes" && request.session
        ? await readSessionHistory(tx, userId, cert.id, request.session)
        : await readHistory(tx, userId, cert.id),
    );
    if (chosen.length === 0) {
      throw new ApiError("invalid_input", [{ path: "", code: "no_questions" }]);
    }

    const [created] = await tx
      .insert(studySession)
      .values({
        userId,
        certificationId: cert.id,
        kind: request.kind,
        startedAt: now,
        expiresAt: request.kind === "exam" ? examDeadline(cert, chosen.length, now) : null,
      })
      // Only the index that allows one open session can conflict.
      .onConflictDoNothing()
      .returning();
    if (!created) throw new ApiError("conflict");

    await tx.insert(studySessionQuestion).values(toSessionQuestions(created, chosen));
    return readState(tx, created, now);
  });
}

export async function getSession(
  db: Database,
  userId: string,
  sessionId: string,
  now = new Date(),
): Promise<SessionState> {
  return readState(db, await findSession(db, userId, sessionId, now), now);
}

/** The session to resume, or null. */
export async function getOpenSession(
  db: Database,
  userId: string,
  certificationId: string,
  now = new Date(),
): Promise<SessionState | null> {
  await submitExpiredExams(db, userId, now);
  const [open] = await db
    .select()
    .from(studySession)
    .where(
      and(
        eq(studySession.userId, userId),
        eq(studySession.certificationId, certificationId),
        eq(studySession.status, "open"),
      ),
    );
  return open ? readState(db, open, now) : null;
}

/** Ending a session twice is not an error: time may run out while the learner submits. */
export async function endSession(
  db: Database,
  userId: string,
  sessionId: string,
  action: EndAction,
  now = new Date(),
): Promise<SessionState> {
  return db.transaction(async tx => {
    const session = await lockSession(tx, userId, sessionId, now);
    if (session.status !== "open") return readState(tx, session, now);

    const [ended] = await tx
      .update(studySession)
      .set({ status: await finalStatus(tx, session, action), endedAt: now })
      .where(eq(studySession.id, session.id))
      .returning();
    return readState(tx, ended, now);
  });
}

/** Reads a session and makes other requests that change it wait for this transaction. */
export async function lockSession(
  tx: Database,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<StudySession> {
  await submitExpiredExams(tx, userId, now);
  const [session] = await tx
    .select()
    .from(studySession)
    .where(ownedBy(userId, sessionId))
    .for("update");
  if (!session) throw new ApiError("not_found");
  return session;
}

/** Runs before every read or change, so an exam ends on time even if the browser is closed. */
export async function submitExpiredExams(db: Database, userId: string, now: Date): Promise<void> {
  await db
    .update(studySession)
    .set({ status: "completed", endedAt: sql`${studySession.expiresAt}` })
    .where(
      and(
        eq(studySession.userId, userId),
        eq(studySession.status, "open"),
        lte(studySession.expiresAt, now),
      ),
    );
}

export async function findSession(
  db: Database,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<StudySession> {
  await submitExpiredExams(db, userId, now);
  const [session] = await db.select().from(studySession).where(ownedBy(userId, sessionId));
  if (!session) throw new ApiError("not_found");
  return session;
}

const ownedBy = (userId: string, sessionId: string) =>
  and(eq(studySession.id, sessionId), eq(studySession.userId, userId));

export async function findCertification(db: Database, id: string): Promise<Certification> {
  const [found] = await db.select().from(certification).where(eq(certification.id, id));
  if (!found) {
    throw new ApiError("invalid_input", [
      { path: "certificationId", code: "unknown_certification" },
    ]);
  }
  return found;
}

export const readDomains = (db: Database, certificationId: string) =>
  db
    .select({ key: domain.key, weight: domain.weight })
    .from(domain)
    .where(eq(domain.certificationId, certificationId))
    .orderBy(asc(domain.position));

/** The time per question is that of the real exam. */
function examDeadline(cert: Certification, questions: number, start: Date): Date {
  const seconds = Math.round((cert.examMinutes * 60 * questions) / cert.examQuestions);
  return new Date(start.getTime() + seconds * 1000);
}

const toSessionQuestions = (session: StudySession, questions: PoolQuestion[]) =>
  questions.map((q, i) => ({
    sessionId: session.id,
    position: i + 1,
    certificationId: session.certificationId,
    questionId: q.id,
    version: q.version,
    itemOrder: shuffle(getQuestionType(q.type).itemIds(q.content)),
  }));

async function finalStatus(
  db: Database,
  session: StudySession,
  action: EndAction,
): Promise<SessionStatus> {
  if (session.kind === "exam") return action === "submit" ? "completed" : "abandoned";
  const answered = await db.$count(
    studySessionQuestion,
    and(eq(studySessionQuestion.sessionId, session.id), isNotNull(studySessionQuestion.answer)),
  );
  return answered > 0 ? "completed" : "abandoned";
}

async function readState(db: Database, session: StudySession, now: Date): Promise<SessionState> {
  const rows = await db
    .select({
      answered: sql<boolean>`${studySessionQuestion.answer} is not null`,
      flagged: studySessionQuestion.flagged,
      grading: studySessionQuestion.grading,
      score: studySessionQuestion.score,
    })
    .from(studySessionQuestion)
    .where(eq(studySessionQuestion.sessionId, session.id))
    .orderBy(asc(studySessionQuestion.position));
  const questions = rows.map(({ answered, flagged, ...result }) => {
    const score = isRevealed(session, answered) ? finalScore(result) : null;
    return { answered, flagged, right: score === null ? null : isRight(score) };
  });
  const { id, certificationId, kind, status } = session;
  return { id, certificationId, kind, status, secondsLeft: secondsLeft(session, now), questions };
}

/** Whether the learner may know how a question went. */
export const isRevealed = ({ kind, status }: StudySession, answered: boolean): boolean =>
  kind === "exam" ? status === "completed" : answered;

function secondsLeft({ status, expiresAt }: StudySession, now: Date): number | null {
  if (!expiresAt) return null;
  if (status !== "open") return 0;
  return Math.ceil((expiresAt.getTime() - now.getTime()) / 1000);
}

/** Ids of the questions of the open session: elsewhere nothing may help to answer them. */
export async function readQuestionsBeingAsked(
  db: Database,
  userId: string,
  certificationId: string,
): Promise<Set<string>> {
  const rows = await db
    .select({ id: studySessionQuestion.questionId })
    .from(studySessionQuestion)
    .innerJoin(studySession, eq(studySession.id, studySessionQuestion.sessionId))
    .where(
      and(
        eq(studySession.userId, userId),
        eq(studySession.certificationId, certificationId),
        eq(studySession.status, "open"),
      ),
    );
  return new Set(rows.map(({ id }) => id));
}
