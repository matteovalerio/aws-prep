// Used instead of `drizzle-kit migrate`, which exits without saying why it failed.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set: see .env.example");

// Any fixed number works, as long as every run uses the same one.
const MIGRATION_LOCK = 7;

const client = new Client({ connectionString });
await client.connect();
try {
  // Two deploys can start together: the second waits here. Released when the connection closes.
  await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK]);
  await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
  console.log("Migrations applied.");
} finally {
  await client.end();
}
