import "server-only";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { type SessionResult, type SessionSummary, summarizeSessions } from "@/lib/study/results";
import { tally } from "@/lib/study/score";
import { ApiError } from "../api";
import { question, questionVersion, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";
import { finalScore, readAnswers } from "./history";
import { readConceptIds } from "./question-pool";
import {
  findCertification,
  findSession,
  readDomains,
  type StudySession,
  submitExpiredExams,
} from "./sessions";

/** Every completed session, from the latest. */
export async function listSessions(
  db: Database,
  userId: string,
  certificationId: string,
  now = new Date(),
): Promise<SessionSummary[]> {
  await submitExpiredExams(db, userId, now);
  return summarizeSessions(await readAnswers(db, userId, certificationId));
}

/** The score of a completed session. A session still open has none to show, and an
    abandoned one does not count. */
export async function getSessionResult(
  db: Database,
  userId: string,
  sessionId: string,
  now = new Date(),
): Promise<SessionResult> {
  const session = await findSession(db, userId, sessionId, now);
  const { id, certificationId, kind, status, startedAt, endedAt } = session;
  if (status !== "completed" || endedAt === null) throw new ApiError("conflict");

  const { passMark } = await findCertification(db, certificationId);
  const questions = await readScores(db, session);
  const byDomain = Map.groupBy(questions, q => q.domain);
  const domains = (await readDomains(db, certificationId)).flatMap(({ key }) => {
    const ofDomain = byDomain.get(key);
    return ofDomain ? [{ key, ...tally(ofDomain) }] : [];
  });
  return {
    id,
    certificationId,
    kind,
    startedAt,
    endedAt,
    passMark,
    ...tally(questions),
    domains,
    questions,
  };
}

async function readScores(
  db: Database,
  { id, kind, certificationId }: StudySession,
): Promise<SessionResult["questions"]> {
  const rows = await db
    .select({
      questionId: studySessionQuestion.questionId,
      position: studySessionQuestion.position,
      prompt: questionVersion.prompt,
      domain: question.domainKey,
      task: question.taskCode,
      flagged: studySessionQuestion.flagged,
      grading: studySessionQuestion.grading,
      score: studySessionQuestion.score,
    })
    .from(studySessionQuestion)
    .innerJoin(
      question,
      and(
        eq(question.certificationId, studySessionQuestion.certificationId),
        eq(question.id, studySessionQuestion.questionId),
      ),
    )
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, studySessionQuestion.certificationId),
        eq(questionVersion.questionId, studySessionQuestion.questionId),
        eq(questionVersion.version, studySessionQuestion.version),
      ),
    )
    .where(
      and(
        eq(studySessionQuestion.sessionId, id),
        kind === "exam" ? undefined : isNotNull(studySessionQuestion.answer),
      ),
    )
    .orderBy(asc(studySessionQuestion.position));

  const concepts = await readConceptIds(db, certificationId);
  return rows.map(({ questionId, grading, score, ...row }) => ({
    ...row,
    concepts: concepts.get(questionId) ?? [],
    answered: grading !== null,
    score: finalScore({ grading, score }),
  }));
}
