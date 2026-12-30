import "server-only";
import { and, asc, count, eq, sql } from "drizzle-orm";
import { concept, conceptTranslation, questionConcept, questionVersion } from "../db/schema";
import type { Database } from "../db/types";

/** A topic that crosses domains. */
export interface ConceptInfo {
  id: string;
  label: string;
  /** How many published questions it has. */
  questions: number;
}

/** Those with something to practice, in their order. Names are in the language asked for
    where they are translated, otherwise in that of the exam. */
export async function getConcepts(
  db: Database,
  certificationId: string,
  locale: string,
): Promise<ConceptInfo[]> {
  return db
    .select({
      id: concept.id,
      label: sql<string>`coalesce(${conceptTranslation.label}, ${concept.label})`,
      questions: count(),
    })
    .from(concept)
    .innerJoin(
      questionConcept,
      and(
        eq(questionConcept.certificationId, concept.certificationId),
        eq(questionConcept.conceptId, concept.id),
      ),
    )
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, questionConcept.certificationId),
        eq(questionVersion.questionId, questionConcept.questionId),
        eq(questionVersion.status, "published"),
      ),
    )
    .leftJoin(
      conceptTranslation,
      and(
        eq(conceptTranslation.certificationId, concept.certificationId),
        eq(conceptTranslation.conceptId, concept.id),
        eq(conceptTranslation.locale, locale),
      ),
    )
    .where(eq(concept.certificationId, certificationId))
    .groupBy(concept.id, concept.label, concept.position, conceptTranslation.label)
    .orderBy(asc(concept.position));
}
