import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import type { Database } from "./types";

function connect(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set: see .env.example");

  const pool = new Pool({ connectionString });
  // Without a listener, a connection the server closes while idle would crash the process.
  pool.on("error", error => console.error("Idle database connection lost:", error.message));
  attachDatabasePool(pool);
  return drizzle({ client: pool, schema });
}

// Kept on globalThis because `next dev` reloads this module on every change,
// and each reload would otherwise open another pool.
const shared = globalThis as { __certprepDatabase?: Database };

/** Connects on first use, so the build and pages without data need no database. */
export function getDatabase(): Database {
  return (shared.__certprepDatabase ??= connect());
}
