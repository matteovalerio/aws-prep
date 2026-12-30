import "server-only";
import { and, eq, inArray, notInArray } from "drizzle-orm";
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

/** Everything except questions. Domains and tasks no longer in the file stay until
    `deleteStaleStructure`, because the questions may still point to them. */
export async function writeStructure(db: Database, file: CertificationFile): Promise<void> {
  await writeDomains(db, file);
  await writeTasks(db, file);
  await writeConcepts(db, file);
  await writeFlashcards(db, file);
}

export async function writeCertification(db: Database, file: CertificationFile): Promise<void> {
  await upsert(db, certification, [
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
  await upsert(
    db,
    certificationTranslation,
    Object.entries(file.translations).map(([locale, texts]) => ({
      certificationId: file.id,
      locale,
      ...texts,
    })),
  );
}

async function writeDomains(db: Database, { id: certificationId, domains }: CertificationFile) {
  await upsert(
    db,
    domain,
    domains.map(({ translations: _, ...d }, position) => ({ certificationId, position, ...d })),
  );
  await upsert(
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
}

async function writeTasks(db: Database, { id: certificationId, tasks }: CertificationFile) {
  await detachMovedTasks(db, certificationId, tasks);
  await upsert(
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
  await upsert(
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
  await upsert(
    db,
    concept,
    concepts.map(({ translations: _, ...c }, position) => ({ certificationId, position, ...c })),
  );
  await upsert(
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
}

async function writeFlashcards(
  db: Database,
  { id: certificationId, flashcards }: CertificationFile,
) {
  await upsert(
    db,
    flashcard,
    flashcards.map(({ translations: _, ...c }, position) => ({ certificationId, position, ...c })),
  );
  await upsert(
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
}

export async function deleteStaleStructure(db: Database, file: CertificationFile): Promise<void> {
  await db.delete(task).where(
    and(
      eq(task.certificationId, file.id),
      notInArray(
        task.code,
        file.tasks.map(t => t.code),
      ),
    ),
  );
  await db.delete(domain).where(
    and(
      eq(domain.certificationId, file.id),
      notInArray(
        domain.key,
        file.domains.map(d => d.key),
      ),
    ),
  );
}
