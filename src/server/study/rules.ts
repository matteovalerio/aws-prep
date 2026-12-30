import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { findRules, type Rule, type RulesQuery } from "@/lib/study/rules";
import {
  domain,
  question,
  questionVersion,
  studySession,
  studySessionQuestion,
  task,
} from "../db/schema";
import type { Database } from "../db/types";
import { readHistory } from "./history";
import { findCertification, submitExpiredExams } from "./sessions";

/** Rules of the published questions, in the order of domains and tasks. */
export async function listRules(
  db: Database,
  userId: string,
  query: RulesQuery,
  now = new Date(),
): Promise<Rule[]> {
  await submitExpiredExams(db, userId, now);
  const { id } = await findCertification(db, query.certificationId);
  const questions = await db
    .select({
      id: question.id,
      takeaway: questionVersion.takeaway,
      prompt: questionVersion.prompt,
      domain: question.domainKey,
      task: question.taskCode,
    })
    .from(question)
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, question.certificationId),
        eq(questionVersion.questionId, question.id),
        eq(questionVersion.status, "published"),
      ),
    )
    .innerJoin(
      domain,
      and(eq(domain.certificationId, question.certificationId), eq(domain.key, question.domainKey)),
    )
    .leftJoin(
      task,
      and(eq(task.certificationId, question.certificationId), eq(task.code, question.taskCode)),
    )
    .where(eq(question.certificationId, id))
    .orderBy(asc(domain.position), asc(task.position), asc(question.id));
  const known = await readKnownQuestions(db, userId, id);
  return findRules(
    questions.map(({ id: questionId, prompt, ...rule }) => ({
      ...rule,
      prompt: known.has(questionId) ? prompt : null,
    })),
    query,
  );
}

/** Ids of the questions answered in completed sessions and not being asked again now. */
async function readKnownQuestions(
  db: Database,
  userId: string,
  certificationId: string,
): Promise<Set<string>> {
  const history = await readHistory(db, userId, certificationId);
  const beingAsked = await db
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
  return new Set(history.keys()).difference(new Set(beingAsked.map(q => q.id)));
}
