import "server-only";
import { isDeepStrictEqual } from "node:util";
import { and, eq, isNull, lt } from "drizzle-orm";
import { getQuestionType } from "@/lib/question-types";
import type { QuestionUpdate, SessionQuestion } from "@/lib/study/session";
import { ApiError } from "../api";
import { question, questionVersion, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";
import { findSession, lockSession, type StudySession } from "./sessions";

/** A question of an open session. In practice, one is served only after the answers to
    those before it; in a mock exam the learner moves freely. */
export async function getSessionQuestion(
  db: Database,
  userId: string,
  sessionId: string,
  position: number,
  now = new Date(),
): Promise<SessionQuestion> {
  const session = await findSession(db, userId, sessionId, now);
  return forLearner(await readQuestion(db, session, position));
}

/** Saves an answer, a flag or both. In practice an answer is final, while a mock exam
    accepts changes until it is submitted. */
export async function updateSessionQuestion(
  db: Database,
  userId: string,
  sessionId: string,
  position: number,
  update: QuestionUpdate,
  now = new Date(),
): Promise<SessionQuestion> {
  return db.transaction(async tx => {
    const session = await lockSession(tx, userId, sessionId, now);
    const current = await readQuestion(tx, session, position);

    const answer =
      update.answer === undefined ? current.answer : readAnswer(current, update.answer);
    const flagged = update.flagged ?? current.flagged;
    const isNewAnswer = !isDeepStrictEqual(answer, current.answer);
    if (isNewAnswer && current.answer !== null && session.kind !== "exam") {
      throw new ApiError("conflict");
    }

    const answeredAt = answer === null ? null : now;
    await tx
      .update(studySessionQuestion)
      .set({ flagged, ...(isNewAnswer && { answer, answeredAt }) })
      .where(at(sessionId, position));
    return forLearner({ ...current, answer, flagged });
  });
}

const at = (sessionId: string, position: number) =>
  and(eq(studySessionQuestion.sessionId, sessionId), eq(studySessionQuestion.position, position));

async function readQuestion(db: Database, session: StudySession, position: number) {
  if (session.status !== "open") throw new ApiError("conflict");

  const [found] = await db
    .select({
      position: studySessionQuestion.position,
      type: questionVersion.type,
      domain: question.domainKey,
      task: question.taskCode,
      level: question.level,
      prompt: questionVersion.prompt,
      content: questionVersion.content,
      itemOrder: studySessionQuestion.itemOrder,
      answer: studySessionQuestion.answer,
      flagged: studySessionQuestion.flagged,
    })
    .from(studySessionQuestion)
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, studySessionQuestion.certificationId),
        eq(questionVersion.questionId, studySessionQuestion.questionId),
        eq(questionVersion.version, studySessionQuestion.version),
      ),
    )
    .innerJoin(
      question,
      and(
        eq(question.certificationId, studySessionQuestion.certificationId),
        eq(question.id, studySessionQuestion.questionId),
      ),
    )
    .where(at(session.id, position));
  if (!found) throw new ApiError("not_found");

  if (session.kind !== "exam" && (await hasUnansweredBefore(db, session.id, position))) {
    throw new ApiError("conflict");
  }
  return found;
}

type StoredQuestion = Awaited<ReturnType<typeof readQuestion>>;

async function hasUnansweredBefore(
  db: Database,
  sessionId: string,
  position: number,
): Promise<boolean> {
  const unanswered = await db.$count(
    studySessionQuestion,
    and(
      eq(studySessionQuestion.sessionId, sessionId),
      lt(studySessionQuestion.position, position),
      isNull(studySessionQuestion.answer),
    ),
  );
  return unanswered > 0;
}

function readAnswer({ type, content, itemOrder }: StoredQuestion, input: unknown): unknown {
  if (input === null) return null;
  const result = getQuestionType(type).answerSchema(content, itemOrder).safeParse(input);
  if (!result.success) {
    throw new ApiError("invalid_input", [{ path: "answer", code: "invalid_answer" }]);
  }
  return result.data;
}

function forLearner({ itemOrder, content, answer, ...rest }: StoredQuestion): SessionQuestion {
  const type = getQuestionType(rest.type);
  return {
    ...rest,
    content: type.forLearner(content, itemOrder),
    answer: answer === null ? null : type.answerForLearner(answer, itemOrder),
  };
}
