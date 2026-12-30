import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { task, taskTranslation } from "../db/schema";
import type { Database } from "../db/types";

/** Names of the official tasks, by code, in the language asked for where they are translated,
    otherwise in that of the exam. */
export async function getTaskLabels(
  db: Database,
  certificationId: string,
  locale: string,
): Promise<Record<string, string>> {
  const rows = await db
    .select({
      code: task.code,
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
    .where(eq(task.certificationId, certificationId));
  return Object.fromEntries(rows.map(({ code, label }) => [code, label]));
}
