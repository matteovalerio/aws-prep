import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { findRules, type Rule, type RulesQuery } from "@/lib/study/rules";
import { domain, question, questionVersion, task } from "../db/schema";
import type { Database } from "../db/types";
import { findCertification } from "./sessions";

/** Rules of the published questions, in the order of domains and tasks. */
export async function listRules(db: Database, query: RulesQuery): Promise<Rule[]> {
  const { id } = await findCertification(db, query.certificationId);
  const questions = await db
    .select({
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
  return findRules(questions, query);
}
