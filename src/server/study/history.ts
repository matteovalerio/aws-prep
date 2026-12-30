import "server-only";
import { and, asc, eq, isNotNull, or, sql } from "drizzle-orm";
import { getQuestionType } from "@/lib/question-types";
import { type StudyHistory, toHistory } from "@/lib/study/history";
import { questionVersion, studySession, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";

/** What the learner's completed sessions say about each question. In a mock exam
    a question left without an answer is a wrong one; in practice it does not count. */
export async function readHistory(
  db: Database,
  userId: string,
  certificationId: string,
): Promise<StudyHistory> {
  const answers = await db
    .select({
      questionId: studySessionQuestion.questionId,
      answer: studySessionQuestion.answer,
      type: questionVersion.type,
      solution: questionVersion.solution,
    })
    .from(studySessionQuestion)
    .innerJoin(studySession, eq(studySession.id, studySessionQuestion.sessionId))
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
        eq(studySession.userId, userId),
        eq(studySession.certificationId, certificationId),
        eq(studySession.status, "completed"),
        or(eq(studySession.kind, "exam"), isNotNull(studySessionQuestion.answer)),
      ),
    )
    .orderBy(asc(sql`coalesce(${studySessionQuestion.answeredAt}, ${studySession.endedAt})`));

  return toHistory(
    answers.map(({ questionId, answer, type, solution }) => ({
      questionId,
      correct: answer !== null && getQuestionType(type).isCorrect(solution, answer),
    })),
  );
}
