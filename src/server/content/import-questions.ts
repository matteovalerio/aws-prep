import "server-only";
import { and, eq, inArray, or } from "drizzle-orm";
import {
  question,
  questionConcept,
  questionVersion,
  questionVersionTranslation,
} from "../db/schema";
import type { Database } from "../db/types";
import { upsert } from "../db/upsert";
import {
  type FileQuestion,
  planVersion,
  type StoredVersion,
  type VersionPlan,
} from "./plan-version";

export interface PlannedQuestion {
  question: FileQuestion;
  plan: VersionPlan;
}

export async function readVersions(
  db: Database,
  certificationId: string,
): Promise<Map<string, StoredVersion[]>> {
  const versions = await db
    .select()
    .from(questionVersion)
    .where(eq(questionVersion.certificationId, certificationId));
  const translations = await db
    .select()
    .from(questionVersionTranslation)
    .where(eq(questionVersionTranslation.certificationId, certificationId));

  const translationsOf = Map.groupBy(translations, t => `${t.questionId}:${t.version}`);
  return Map.groupBy(
    versions.map(v => ({
      ...v,
      translations: translationsOf.get(`${v.questionId}:${v.version}`) ?? [],
    })),
    v => v.questionId,
  );
}

export function planQuestions(
  questions: FileQuestion[],
  stored: Map<string, StoredVersion[]>,
): { planned: PlannedQuestion[]; problems: string[] } {
  const planned: PlannedQuestion[] = [];
  const problems: string[] = [];
  for (const q of questions) {
    const plan = planVersion(q, stored.get(q.id) ?? []);
    if (plan) planned.push({ question: q, plan });
    else problems.push(`questions[${q.id}]: has a draft edited by a person, publish or delete it`);
  }
  return { planned, problems };
}

/** Returns the ids of the questions it changed. */
export async function writeQuestions(
  db: Database,
  certificationId: string,
  planned: PlannedQuestion[],
): Promise<Set<string>> {
  const rows = await upsert(
    db,
    question,
    planned.map(({ question: q }) => ({
      certificationId,
      id: q.id,
      domainKey: q.domain,
      taskCode: q.task ?? null,
      level: q.level,
      isTrial: q.trial,
    })),
  );
  const versions = await writeVersions(db, certificationId, planned);
  const translations = await writeTranslations(db, certificationId, planned);
  const links = await writeConceptLinks(db, certificationId, planned);

  return new Set([
    ...rows.map(r => r.id),
    ...versions,
    ...translations.map(t => t.questionId),
    ...links.map(l => l.questionId),
  ]);
}

async function writeVersions(
  db: Database,
  certificationId: string,
  planned: PlannedQuestion[],
): Promise<string[]> {
  const written = planned.filter(({ plan }) => plan.writes);
  const retiring = planned.filter(({ plan }) => plan.retires !== null).map(p => p.question.id);
  const replaced = written.filter(({ plan }) => plan.replacesDraft).map(p => p.question.id);
  const withStatus = (status: "draft" | "published", ids: string[]) =>
    and(
      eq(questionVersion.certificationId, certificationId),
      eq(questionVersion.status, status),
      inArray(questionVersion.questionId, ids),
    );

  // First, because a question can have only one published version and one draft.
  await db.delete(questionVersion).where(withStatus("draft", replaced));
  await db
    .update(questionVersion)
    .set({ status: "retired", updatedBy: null })
    .where(withStatus("published", retiring));

  if (written.length > 0) {
    await db.insert(questionVersion).values(
      written.map(({ question: q, plan }) => ({
        certificationId,
        questionId: q.id,
        version: plan.target!,
        status: q.status,
        type: q.type,
        prompt: q.prompt,
        content: q.content,
        solution: q.solution,
        explanation: q.explanation,
        takeaway: q.takeaway,
      })),
    );
  }
  return [...retiring, ...written.map(p => p.question.id)];
}

function writeTranslations(db: Database, certificationId: string, planned: PlannedQuestion[]) {
  return upsert(
    db,
    questionVersionTranslation,
    planned.flatMap(({ question: q, plan }) => {
      const version = plan.target;
      if (version === null) return [];
      return Object.entries(q.translations).map(([locale, t]) => ({
        certificationId,
        questionId: q.id,
        version,
        locale,
        prompt: t.prompt ?? null,
        content: t.content ?? null,
        explanation: t.explanation,
        takeaway: t.takeaway,
      }));
    }),
  );
}

/** Returns the links it added or removed. */
async function writeConceptLinks(
  db: Database,
  certificationId: string,
  planned: PlannedQuestion[],
): Promise<{ questionId: string }[]> {
  const linkKey = (questionId: string, conceptId: string) => `${questionId}:${conceptId}`;
  const wanted = planned.flatMap(({ question: q }) =>
    q.concepts.map(conceptId => ({ certificationId, questionId: q.id, conceptId })),
  );
  const wantedKeys = new Set(wanted.map(l => linkKey(l.questionId, l.conceptId)));
  const stored = await db
    .select()
    .from(questionConcept)
    .where(
      and(
        eq(questionConcept.certificationId, certificationId),
        inArray(
          questionConcept.questionId,
          planned.map(p => p.question.id),
        ),
      ),
    );
  const storedKeys = new Set(stored.map(l => linkKey(l.questionId, l.conceptId)));

  const removed = stored.filter(l => !wantedKeys.has(linkKey(l.questionId, l.conceptId)));
  const added = wanted.filter(l => !storedKeys.has(linkKey(l.questionId, l.conceptId)));

  if (removed.length > 0) {
    await db
      .delete(questionConcept)
      .where(
        and(
          eq(questionConcept.certificationId, certificationId),
          or(
            ...removed.map(l =>
              and(
                eq(questionConcept.questionId, l.questionId),
                eq(questionConcept.conceptId, l.conceptId),
              ),
            ),
          ),
        ),
      );
  }
  if (added.length > 0) await db.insert(questionConcept).values(added);
  return [...removed, ...added];
}
