import "server-only";
import { and, asc, count, eq, isNotNull, lte, or } from "drizzle-orm";
import { countAnswers, type VersionStats } from "@/lib/study/question-stats";
import { ApiError } from "../api";
import { questionVersion, studySession, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";

/** What learners answered in completed sessions, for each version of a question: the
    options may change from one to the next. */
export async function getQuestionStats(
  db: Database,
  certificationId: string,
  questionId: string,
  now = new Date(),
): Promise<VersionStats[]> {
  const versions = await db
    .select({
      version: questionVersion.version,
      status: questionVersion.status,
      type: questionVersion.type,
      content: questionVersion.content,
    })
    .from(questionVersion)
    .where(
      and(
        eq(questionVersion.certificationId, certificationId),
        eq(questionVersion.questionId, questionId),
      ),
    )
    .orderBy(asc(questionVersion.version));
  if (versions.length === 0) throw new ApiError("not_found");

  const { version, answer, score } = studySessionQuestion;
  const given = await db
    .select({ version, answer, score, count: count() })
    .from(studySessionQuestion)
    .innerJoin(studySession, eq(studySession.id, studySessionQuestion.sessionId))
    .where(
      and(
        eq(studySessionQuestion.certificationId, certificationId),
        eq(studySessionQuestion.questionId, questionId),
        or(
          eq(studySession.status, "completed"),
          // Out of time, but its learner has not come back since: it counts as submitted.
          and(eq(studySession.status, "open"), lte(studySession.expiresAt, now)),
        ),
        isNotNull(answer),
      ),
    )
    .groupBy(version, answer, score);
  const byVersion = Map.groupBy(given, g => g.version);

  return versions.map(({ type, content, ...rest }) => ({
    ...rest,
    ...countAnswers(type, content, byVersion.get(rest.version) ?? []),
  }));
}
