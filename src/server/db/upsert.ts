import "server-only";
import { getTableColumns, sql } from "drizzle-orm";
import { getTableConfig, type PgColumn, type PgTable } from "drizzle-orm/pg-core";
import type { Database } from "./types";

/** Edit marks: they follow a change, they are not one. */
const EDIT_MARKS = ["updated_at", "updated_by"];

/** Inserts the rows and overwrites the ones already there with the same primary key.
    Returns the rows it wrote: those already equal are left alone, with their edit marks. */
export async function upsert<T extends PgTable>(
  db: Database,
  table: T,
  rows: T["$inferInsert"][],
): Promise<T["$inferSelect"][]> {
  if (rows.length === 0) return [];

  const { primaryKeys, columns } = getTableConfig(table);
  const key: PgColumn[] = primaryKeys[0]?.columns ?? columns.filter(c => c.primary);
  const others = Object.entries<PgColumn>(getTableColumns(table)).filter(
    ([, column]) => !key.includes(column),
  );
  const incoming = (column: PgColumn) => sql`excluded.${sql.identifier(column.name)}`;
  const compared = others.map(([, column]) => column).filter(c => !EDIT_MARKS.includes(c.name));

  const written = await db
    .insert(table)
    .values(rows)
    .onConflictDoUpdate({
      target: key,
      set: Object.fromEntries(others.map(([name, column]) => [name, incoming(column)])) as never,
      setWhere: sql`(${sql.join(compared, sql`, `)}) is distinct from (${sql.join(compared.map(incoming), sql`, `)})`,
    })
    .returning();
  return written as T["$inferSelect"][];
}
