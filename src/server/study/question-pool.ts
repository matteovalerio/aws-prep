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

  const links = await db
    .select()
    .from(questionConcept)
    .where(eq(questionConcept.certificationId, certificationId));
  const conceptsOf = Map.groupBy(links, link => link.questionId);

  return questions.map(q => ({
    ...q,
    concepts: (conceptsOf.get(q.id) ?? []).map(link => link.conceptId),
  }));
}
