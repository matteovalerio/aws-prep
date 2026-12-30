import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/** What query functions accept: any Postgres driver, or an open transaction. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
