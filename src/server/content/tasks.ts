import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { task, taskTranslation } from "../db/schema";
import type { Database } from "../db/types";

/** One of the official topics of an exam. */
export interface TaskInfo {
  code: string;
  domain: string;
  label: string;
}

/** In their official order. Names are in the language asked for where they are translated,
    otherwise in that of the exam. */
export async function getTasks(
  db: Database,
  certificationId: string,
  locale: string,
): Promise<TaskInfo[]> {
  return db
    .select({
      code: task.code,
      domain: task.domainKey,
      label: sql<string>`coalesce(${taskTranslation.label}, ${task.label})`,
    })
    .from(task)
    .leftJoin(
      taskTranslation,
      and(
        eq(taskTranslation.certificationId, task.certificationId),
        eq(taskTranslation.taskCode, task.code),
        eq(taskTranslation.locale, locale),
      ),
    )
    .where(eq(task.certificationId, certificationId))
    .orderBy(asc(task.position));
}
