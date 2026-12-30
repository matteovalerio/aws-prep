import "server-only";
import { isDeepStrictEqual } from "node:util";
import { and, eq, isNull, lt } from "drizzle-orm";
import { getQuestionType } from "@/lib/question-types";
import type { Grading, Outcome, QuestionUpdate, SessionQuestion } from "@/lib/study/session";
import { ApiError } from "../api";
import { question, questionVersion, studySessionQuestion } from "../db/schema";
import type { Database } from "../db/types";
import { finalScore } from "./history";
import { findSession, lockSession, type StudySession } from "./sessions";

/** A question of an open session, or one to review in a completed session. */
export async function getSessionQuestion(
  db: Database,
  userId: string,
  sessionId: string,
  position: number,
  now = new Date(),
): Promise<SessionQuestion> {
  const session = await findSession(db, userId, sessionId, now);
  const found = await readQuestion(db, session, position);
  if (session.status === "open" && (found.answer === null || session.kind === "exam")) {
    await db.update(studySessionQuestion).set({ openedAt: now }).where(at(sessionId, position));
  }
  return forLearner(session, found);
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
    if (session.status !== "open") throw new ApiError("conflict");
    const current = await readQuestion(tx, session, position);

    const answer =
      update.answer === undefined ? current.answer : readAnswer(current, update.answer, "answer");
    const flagged = update.flagged ?? current.flagged;
    const isNewAnswer = !isDeepStrictEqual(answer, current.answer);
    if (isNewAnswer && current.answer !== null && session.kind !== "exam") {
      throw new ApiError("conflict");
    }

    const changes = { flagged, ...(isNewAnswer && toSavedAnswer(current, answer, now)) };
    await tx.update(studySessionQuestion).set(changes).where(at(sessionId, position));
    return forLearner(session, { ...current, ...changes });
  });
}

const at = (sessionId: string, position: number) =>
  and(eq(studySessionQuestion.sessionId, sessionId), eq(studySessionQuestion.position, position));

/** Fails if the learner may not open the question. */
export async function readQuestion(db: Database, session: StudySession, position: number) {
  const [found] = await db
    .select({
      position: studySessionQuestion.position,
      questionId: studySessionQuestion.questionId,
      version: studySessionQuestion.version,
      type: questionVersion.type,
      domain: question.domainKey,
      task: question.taskCode,
      level: question.level,
      prompt: questionVersion.prompt,
      content: questionVersion.content,
      solution: questionVersion.solution,
      explanation: questionVersion.explanation,
      takeaway: questionVersion.takeaway,
      itemOrder: studySessionQuestion.itemOrder,
      answer: studySessionQuestion.answer,
      flagged: studySessionQuestion.flagged,
      grading: studySessionQuestion.grading,
      score: studySessionQuestion.score,
      openedAt: studySessionQuestion.openedAt,
      secondsSpent: studySessionQuestion.secondsSpent,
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

  if (!(await mayOpen(db, session, found))) throw new ApiError("conflict");
  return found;
}

type StoredQuestion = Awaited<ReturnType<typeof readQuestion>>;

/** An open mock exam can be browsed freely, while practice goes one question at a time.
    What practice never reached stays hidden after its end. */
async function mayOpen(
  db: Database,
  { id, kind, status }: StudySession,
  { position, answer }: Pick<StoredQuestion, "position" | "answer">,
): Promise<boolean> {
  if (status === "abandoned") return false;
  if (kind === "exam" || answer !== null) return true;
  return status === "open" && !(await hasUnansweredBefore(db, id, position));
}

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

/** Turns an answer that uses the learner's ids into the one to save. `path` names the field
    of the request in the error. */
export function readAnswer(
  { type, content, itemOrder }: StoredQuestion,
  input: unknown,
  path: string,
): unknown {
  if (input === null) return null;
  const result = getQuestionType(type).answerSchema(content, itemOrder).safeParse(input);
  if (!result.success) {
    throw new ApiError("invalid_input", [{ path, code: "invalid_answer" }]);
  }
  return result.data;
}

/** The score is saved at once, also in a mock exam, which may end with nobody connected. */
function toSavedAnswer(
  { type, solution, openedAt, secondsSpent }: StoredQuestion,
  answer: unknown,
  now: Date,
) {
  const time = openedAt && {
    openedAt: now,
    secondsSpent: (secondsSpent ?? 0) + Math.round((now.getTime() - openedAt.getTime()) / 1000),
  };
  if (answer === null) return { answer, answeredAt: null, grading: null, score: null, ...time };

  const score = getQuestionType(type).grade(solution, answer);
  const grading: Grading = score === null ? "pending" : "graded";
  return { answer, answeredAt: now, grading, score, ...time };
}

function forLearner(session: StudySession, question: StoredQuestion): SessionQuestion {
  const { position, type, domain, task, level, prompt, content, itemOrder, answer, flagged } =
    question;
  const { forLearner: contentForLearner, answerForLearner } = getQuestionType(type);
  return {
    position,
    type,
    domain,
    task,
    level,
    prompt,
    content: contentForLearner(content, itemOrder),
    answer: answer === null ? null : answerForLearner(answer, itemOrder),
    flagged,
    outcome: isRevealed(session, answer) ? toOutcome(question) : null,
  };
}

const isRevealed = ({ kind, status }: StudySession, answer: unknown): boolean =>
  kind === "exam" ? status === "completed" : answer !== null;

function toOutcome(question: StoredQuestion): Outcome {
  const { type, solution, itemOrder, grading, explanation, takeaway } = question;
  return {
    grading: grading ?? "graded",
    score: finalScore(question),
    solution: getQuestionType(type).solutionForLearner(solution, itemOrder),
    explanation,
    takeaway,
  };
}
