import "server-only";
import { and, asc, eq, isNotNull, or, sql } from "drizzle-orm";
import { type StudyHistory, toHistory } from "@/lib/study/history";
import type { StudyAnswer } from "@/lib/study/results";
import { question, studySession, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";

export async function readHistory(
  db: Database,
  userId: string,
  certificationId: string,
): Promise<StudyHistory> {
  return toHistory(await readAnswers(db, userId, certificationId));
}

/** As if the learner had only done that session. */
export async function readSessionHistory(
  db: Database,
  userId: string,
  certificationId: string,
  sessionId: string,
): Promise<StudyHistory> {
  const answers = await readAnswers(db, userId, certificationId);
  return toHistory(answers.filter(a => a.sessionId === sessionId));
}

/** Every answer of the learner's completed sessions, from the oldest. In a mock exam a
    question left without an answer is a wrong one; in practice it does not count. */
export async function readAnswers(
  db: Database,
  userId: string,
  certificationId: string,
): Promise<StudyAnswer[]> {
  const rows = await db
    .select({
      sessionId: studySession.id,
      kind: studySession.kind,
      startedAt: studySession.startedAt,
      endedAt: studySession.endedAt,
      questionId: studySessionQuestion.questionId,
      domain: question.domainKey,
      task: question.taskCode,
      grading: studySessionQuestion.grading,
      score: studySessionQuestion.score,
      answeredAt: studySessionQuestion.answeredAt,
    })
    .from(studySessionQuestion)
    .innerJoin(studySession, eq(studySession.id, studySessionQuestion.sessionId))
    .innerJoin(
      question,
      and(
        eq(question.certificationId, studySessionQuestion.certificationId),
        eq(question.id, studySessionQuestion.questionId),
      ),
    )
    .where(
      and(
        eq(studySession.userId, userId),
        eq(studySession.certificationId, certificationId),
        eq(studySession.status, "completed"),
        or(eq(studySession.kind, "exam"), isNotNull(studySessionQuestion.answer)),
      ),
    )
    .orderBy(asc(sql`coalesce(${studySessionQuestion.answeredAt}, ${studySession.endedAt})`));

  return rows.map(({ grading, score, answeredAt, ...row }) => {
    // The database requires it for a session that is not open.
    const endedAt = row.endedAt!;
    return {
      ...row,
      endedAt,
      score: finalScore({ grading, score }),
      answeredAt: answeredAt ?? endedAt,
    };
  });
}

/** The score once the session is over: a question without an answer is wrong. */
export const finalScore = ({
  grading,
  score,
}: Pick<typeof studySessionQuestion.$inferSelect, "grading" | "score">): number | null =>
  grading === null ? 0 : score;
