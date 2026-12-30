import { and, asc, eq } from "drizzle-orm";
import type { Certification, Question } from "@/types";
import {
  certification,
  concept,
  domain,
  flashcard,
  question,
  questionConcept,
  questionVersion,
  task,
} from "@/server/db/schema";
import type { Database } from "@/server/db/types";

interface ChoiceContent {
  options: { id: string; text: string }[];
}

interface ChoiceSolution {
  correct: string[];
}

/** Rebuilds the package that was imported, except the concept snapshot: the database
    has explicit links instead, see `readConceptsByQuestion`. */
export async function readCertification(db: Database, id: string): Promise<Certification> {
  const [row] = await db.select().from(certification).where(eq(certification.id, id));
  const domains = await db
    .select()
    .from(domain)
    .where(eq(domain.certificationId, id))
    .orderBy(asc(domain.position));
  const tasks = await db
    .select()
    .from(task)
    .where(eq(task.certificationId, id))
    .orderBy(asc(task.position));
  const concepts = await db
    .select()
    .from(concept)
    .where(eq(concept.certificationId, id))
    .orderBy(asc(concept.position));
  const cards = await db
    .select()
    .from(flashcard)
    .where(eq(flashcard.certificationId, id))
    .orderBy(asc(flashcard.position));
  const questions = await db
    .select()
    .from(question)
    .innerJoin(
      questionVersion,
      and(
        eq(questionVersion.certificationId, question.certificationId),
        eq(questionVersion.questionId, question.id),
      ),
    )
    .where(eq(question.certificationId, id));
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    vendor: row.vendor,
    locale: row.locale,
    passMark: row.passMark,
    exam: {
      questions: row.examQuestions,
      minutes: row.examMinutes,
      mockLengths: row.mockLengths,
      scoringNote: row.scoringNote,
      facts: row.facts,
    },
    domains: domains.map(d => ({
      key: d.key,
      label: d.label,
      full: d.fullName,
      weight: d.weight,
      tint: d.tint,
    })),
    taskLabels: Object.fromEntries(tasks.map(t => [t.code, t.label])),
    tasks: Object.fromEntries(questions.map(r => [r.question.id, r.question.taskCode!])),
    questions: questions.map(r => fromRows(r.question, r.question_version)),
    concepts: concepts.map(c => ({ l: c.label, w: c.keywords })),
    cards: cards.map(c => ({ c: c.category, f: c.front, b: c.back })),
  };
}

/** Question id -> concept labels. */
export async function readConceptsByQuestion(
  db: Database,
  certificationId: string,
): Promise<Record<string, string[]>> {
  const links = await db
    .select({ questionId: questionConcept.questionId, label: concept.label })
    .from(questionConcept)
    .innerJoin(
      concept,
      and(
        eq(concept.certificationId, questionConcept.certificationId),
        eq(concept.id, questionConcept.conceptId),
      ),
    )
    .where(eq(questionConcept.certificationId, certificationId))
    .orderBy(asc(concept.position));

  const labels: Record<string, string[]> = {};
  for (const { questionId, label } of links) (labels[questionId] ??= []).push(label);
  return labels;
}

function fromRows(
  { id, domainKey, level }: typeof question.$inferSelect,
  version: typeof questionVersion.$inferSelect,
): Question {
  const { options } = version.content as ChoiceContent;
  const { correct } = version.solution as ChoiceSolution;
  return {
    id,
    d: domainKey,
    lvl: level as Question["lvl"],
    q: version.prompt,
    o: options.map(o => o.text),
    a: correct.map(optionId => options.findIndex(o => o.id === optionId)),
    e: version.explanation,
    k: version.takeaway,
    ...(version.type === "multiple-choice" && { multi: true }),
  };
}
