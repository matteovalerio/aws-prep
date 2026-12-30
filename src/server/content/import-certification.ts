import "server-only";
import { eq, TransactionRollbackError } from "drizzle-orm";
import type { CertificationFile } from "@/lib/certification-file";
import { concept, flashcard, question } from "../db/schema";
import type { Database } from "../db/types";
import { planQuestions, readVersions, writeQuestions } from "./import-questions";
import {
  deleteStaleStructure,
  type StructureChanges,
  writeCertification,
  writeStructure,
} from "./import-structure";

export interface ImportReport {
  /** Ids of questions. `changed` counts any difference, not only the text. */
  questions: { created: string[]; changed: string[]; unchanged: string[] };
  /** Ids of everything else that was created or changed. */
  written: StructureChanges;
  deleted: { domains: string[]; tasks: string[] };
  /** Ids in the database that the file does not mention. The import leaves them as they are. */
  notInFile: { questions: string[]; flashcards: string[]; concepts: string[] };
}

/** The file is valid, but not for what the database holds now. Nothing was written. */
export class ImportRejectedError extends Error {
  constructor(readonly problems: string[]) {
    super(`Import rejected:\n${problems.join("\n")}`);
    this.name = "ImportRejectedError";
  }
}

/** Creates or updates a certification. Either everything is written or nothing is. */
export async function importCertification(
  db: Database,
  file: CertificationFile,
): Promise<ImportReport> {
  return db.transaction(async tx => {
    // First, because it locks the row: a second import of the same certification waits here.
    const certification = await writeCertification(tx, file);

    const stored = await readStoredIds(tx, file.id);
    const { planned, problems } = planQuestions(file.questions, await readVersions(tx, file.id));
    const inFile = new Set(file.questions.map(q => q.id));
    const leftOut = stored.questions.filter(q => !inFile.has(q.id));
    problems.push(...brokenByStructure(file, leftOut));
    if (problems.length > 0) throw new ImportRejectedError(problems);

    const structure = await writeStructure(tx, file);
    const written = await writeQuestions(tx, file.id, planned);
    const deleted = await deleteStaleStructure(tx, file);

    const alreadyThere = new Set(stored.questions.map(q => q.id));
    const ids = [...inFile];
    return {
      questions: {
        created: ids.filter(id => !alreadyThere.has(id)),
        changed: ids.filter(id => alreadyThere.has(id) && written.has(id)),
        unchanged: ids.filter(id => !written.has(id)),
      },
      written: { certification, ...structure },
      deleted,
      notInFile: {
        questions: leftOut.map(q => q.id),
        flashcards: missingFrom(file.flashcards, stored.flashcards),
        concepts: missingFrom(file.concepts, stored.concepts),
      },
    };
  });
}

/** The report of an import, without keeping its changes. */
export async function previewImport(db: Database, file: CertificationFile): Promise<ImportReport> {
  let report: ImportReport | undefined;
  try {
    await db.transaction(async tx => {
      report = await importCertification(tx, file);
      tx.rollback();
    });
  } catch (error) {
    if (!(error instanceof TransactionRollbackError)) throw error;
  }
  return report!;
}

type StoredQuestion = Pick<typeof question.$inferSelect, "id" | "domainKey" | "taskCode">;

async function readStoredIds(db: Database, certificationId: string) {
  return {
    questions: await db
      .select({ id: question.id, domainKey: question.domainKey, taskCode: question.taskCode })
      .from(question)
      .where(eq(question.certificationId, certificationId)),
    flashcards: await db
      .select({ id: flashcard.id })
      .from(flashcard)
      .where(eq(flashcard.certificationId, certificationId)),
    concepts: await db
      .select({ id: concept.id })
      .from(concept)
      .where(eq(concept.certificationId, certificationId)),
  };
}

/** Questions the file leaves out keep their domain and task, so it must still have them. */
function brokenByStructure(file: CertificationFile, leftOut: StoredQuestion[]): string[] {
  const domains = new Set(file.domains.map(d => d.key));
  const domainOfTask = new Map(file.tasks.map(t => [t.code, t.domain]));

  return leftOut.flatMap(({ id, domainKey, taskCode }) => {
    const about = `question "${id}" is in the database but not in the file, and needs`;
    if (!domains.has(domainKey)) return [`${about} domain "${domainKey}"`];
    if (taskCode !== null && domainOfTask.get(taskCode) !== domainKey) {
      return [`${about} task "${taskCode}" in domain "${domainKey}"`];
    }
    return [];
  });
}

const missingFrom = (inFile: { id: string }[], stored: { id: string }[]): string[] => {
  const ids = new Set(inFile.map(item => item.id));
  return stored.map(item => item.id).filter(id => !ids.has(id));
};
