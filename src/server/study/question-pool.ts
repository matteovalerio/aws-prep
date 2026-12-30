import "server-only";
import { and, eq } from "drizzle-orm";
import type { Candidate } from "@/lib/study/choose-questions";
import { question, questionConcept, questionVersion } from "../db/schema";
import type { Database } from "../db/types";

export interface PoolQuestion extends Candidate {
  version: number;
  type: string;
  content: unknown;
}

/** The published questions of a certification. */
export async function readQuestionPool(
  db: Database,
  certificationId: string,
): Promise<PoolQuestion[]> {
  const questions = await db
    .select({
      id: question.id,
      domain: question.domainKey,
      task: question.taskCode,
      isTrial: question.isTrial,
      version: questionVersion.version,
      type: questionVersion.type,
      content: questionVersion.content,
    })
    .from(question)
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, question.certificationId),
        eq(questionVersion.questionId, question.id),
      ),
    )
    .where(
      and(eq(question.certificationId, certificationId), eq(questionVersion.status, "published")),
    );

  const concepts = await readConceptIds(db, certificationId);
  return questions.map(q => ({ ...q, concepts: concepts.get(q.id) ?? [] }));
}

/** The concepts of each question, by question id. */
export async function readConceptIds(
  db: Database,
  certificationId: string,
): Promise<Map<string, string[]>> {
  const links = await db
    .select()
    .from(questionConcept)
    .where(eq(questionConcept.certificationId, certificationId));
  const byQuestion = Map.groupBy(links, link => link.questionId);
  return new Map([...byQuestion].map(([id, ofQuestion]) => [id, ofQuestion.map(l => l.conceptId)]));
}
