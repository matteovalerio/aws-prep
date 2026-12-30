import "server-only";
import { and, asc, eq, inArray, notInArray } from "drizzle-orm";
import type { CertificationFile } from "@/lib/certification-file";
import {
  certification,
  certificationTranslation,
  concept,
  conceptTranslation,
  domain,
  domainTranslation,
  flashcard,
  flashcardTranslation,
  question,
  task,
  taskTranslation,
} from "../db/schema";
import type { Database } from "../db/types";
import { upsert } from "../db/upsert";

/** Ids of what the import wrote, apart from questions. */
export interface StructureChanges {
  /** The certification's own fields. */
  certification: string[];
  domains: string[];
  tasks: string[];
  concepts: string[];
  flashcards: string[];
}

/** Everything except questions. Domains and tasks no longer in the file stay until
    `deleteStaleStructure`, because the questions may still point to them. */
export async function writeStructure(
  db: Database,
  file: CertificationFile,
): Promise<Omit<StructureChanges, "certification">> {
  return {
    domains: await writeDomains(db, file),
    tasks: await writeTasks(db, file),
    concepts: await writeConcepts(db, file),
    flashcards: await writeFlashcards(db, file),
  };
}

const uniqueIds = (...ids: string[]): string[] => [...new Set(ids)];

export async function writeCertification(db: Database, file: CertificationFile): Promise<string[]> {
  const rows = await upsert(db, certification, [
    {
      id: file.id,
      code: file.code,
      vendor: file.vendor,
      locale: file.locale,
      name: file.name,
      passMark: file.passMark,
      examQuestions: file.exam.questions,
      examMinutes: file.exam.minutes,
      mockLengths: file.exam.mockLengths,
      scoringNote: file.exam.scoringNote,
      facts: file.exam.facts,
    },
  ]);
  const translations = await upsert(
    db,
    certificationTranslation,
    Object.entries(file.translations).map(([locale, texts]) => ({
      certificationId: file.id,
      locale,
      ...texts,
    })),
  );
  return uniqueIds(...rows.map(r => r.id), ...translations.map(t => t.certificationId));
}

async function writeDomains(db: Database, { id: certificationId, domains }: CertificationFile) {
  const rows = await upsert(
    db,
    domain,
    domains.map(({ translations: _, ...d }, position) => ({ certificationId, position, ...d })),
  );
  const translations = await upsert(
    db,
    domainTranslation,
    domains.flatMap(d =>
      Object.entries(d.translations).map(([locale, texts]) => ({
        certificationId,
        domainKey: d.key,
        locale,
        ...texts,
      })),
    ),
  );
  return uniqueIds(...rows.map(r => r.key), ...translations.map(t => t.domainKey));
}

async function writeTasks(db: Database, { id: certificationId, tasks }: CertificationFile) {
  await detachMovedTasks(db, certificationId, tasks);
  const rows = await upsert(
    db,
    task,
    tasks.map((t, position) => ({
      certificationId,
      code: t.code,
      domainKey: t.domain,
      position,
      label: t.label,
    })),
  );
  const translations = await upsert(
    db,
    taskTranslation,
    tasks.flatMap(t =>
      Object.entries(t.translations).map(([locale, texts]) => ({
        certificationId,
        taskCode: t.code,
        locale,
        ...texts,
      })),
    ),
  );
  return uniqueIds(...rows.map(r => r.code), ...translations.map(t => t.taskCode));
}

/** A task cannot change domain while questions point to it. They get it back when the
    questions of the file are written. */
async function detachMovedTasks(
  db: Database,
  certificationId: string,
  tasks: CertificationFile["tasks"],
): Promise<void> {
  const stored = await db.select().from(task).where(eq(task.certificationId, certificationId));
  const domainInFile = new Map(tasks.map(t => [t.code, t.domain]));
  const moved = stored
    .filter(t => domainInFile.has(t.code) && domainInFile.get(t.code) !== t.domainKey)
    .map(t => t.code);

  await db
    .update(question)
    .set({ taskCode: null })
    .where(and(eq(question.certificationId, certificationId), inArray(question.taskCode, moved)));
}

async function writeConcepts(db: Database, { id: certificationId, concepts }: CertificationFile) {
  await moveAbsentLast(
    db,
    concept,
    certificationId,
    concepts.map(c => c.id),
  );
  const rows = await upsert(
    db,
    concept,
    concepts.map(({ translations: _, ...c }, position) => ({ certificationId, position, ...c })),
  );
  const translations = await upsert(
    db,
    conceptTranslation,
    concepts.flatMap(c =>
      Object.entries(c.translations).map(([locale, texts]) => ({
        certificationId,
        conceptId: c.id,
        locale,
        ...texts,
      })),
    ),
  );
  return uniqueIds(...rows.map(r => r.id), ...translations.map(t => t.conceptId));
}

async function writeFlashcards(
  db: Database,
  { id: certificationId, flashcards }: CertificationFile,
) {
  await moveAbsentLast(
    db,
    flashcard,
    certificationId,
    flashcards.map(c => c.id),
  );
  const rows = await upsert(
    db,
    flashcard,
    flashcards.map(({ translations: _, ...c }, position) => ({ certificationId, position, ...c })),
  );
  const translations = await upsert(
    db,
    flashcardTranslation,
    flashcards.flatMap(c =>
      Object.entries(c.translations).map(([locale, texts]) => ({
        certificationId,
        flashcardId: c.id,
        locale,
        ...texts,
      })),
    ),
  );
  return uniqueIds(...rows.map(r => r.id), ...translations.map(t => t.flashcardId));
}

/** Without this, what the file leaves out would share a position with something it lists. */
async function moveAbsentLast(
  db: Database,
  table: typeof concept | typeof flashcard,
  certificationId: string,
  idsInFile: string[],
): Promise<void> {
  const absent = await db
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.certificationId, certificationId), notInArray(table.id, idsInFile)))
    .orderBy(asc(table.position), asc(table.id));

  for (const [i, { id }] of absent.entries()) {
    await db
      .update(table)
      .set({ position: idsInFile.length + i })
      .where(and(eq(table.certificationId, certificationId), eq(table.id, id)));
  }
}

/** Returns the ids it deleted. */
export async function deleteStaleStructure(
  db: Database,
  file: CertificationFile,
): Promise<{ domains: string[]; tasks: string[] }> {
  const taskCodes = file.tasks.map(t => t.code);
  const domainKeys = file.domains.map(d => d.key);

  const tasks = await db
    .delete(task)
    .where(and(eq(task.certificationId, file.id), notInArray(task.code, taskCodes)))
    .returning({ code: task.code });
  const domains = await db
    .delete(domain)
    .where(and(eq(domain.certificationId, file.id), notInArray(domain.key, domainKeys)))
    .returning({ key: domain.key });
  return { domains: domains.map(d => d.key), tasks: tasks.map(t => t.code) };
}
