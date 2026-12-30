/* Imports a certification from JSON: see docs/formato-certificazione.md. */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { DrizzleQueryError } from "drizzle-orm";
import { parseCertificationFile } from "@/lib/certification-file";
import {
  type ImportReport,
  ImportRejectedError,
  importCertification,
  previewImport,
} from "@/server/content/import-certification";
import { getDatabase } from "@/server/db/client";

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    options: { "dry-run": { type: "boolean", default: false } },
    allowPositionals: true,
  });
  const [path] = positionals;
  if (!path) fail(["Usage: npm run content:import -- [--dry-run] <file.json>"]);

  const { file, problems } = parseCertificationFile(await readJson(path));
  if (!file) fail([`${path} has ${problems.length} problems, nothing was imported:`, ...problems]);

  const dryRun = values["dry-run"];
  console.log(`${file.code} into ${databaseName()}${dryRun ? " (dry run)" : ""}`);
  const report = await (dryRun ? previewImport : importCertification)(getDatabase(), file);
  console.log(describe(report));
  if (dryRun) console.log("Dry run: nothing was saved.");
}

async function readJson(path: string): Promise<unknown> {
  const text = await readFile(path, "utf8");
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${path} is not valid JSON: ${(error as Error).message}`);
  }
}

/** Host and database only: the address also holds the password. */
function databaseName(): string {
  const address = process.env.DATABASE_URL;
  if (!address) fail(["DATABASE_URL is not set: see docs/database.md"]);
  const { host, pathname } = new URL(address);
  return `${host}${pathname}`;
}

function describe({ questions, written, deleted, notInFile }: ImportReport): string {
  const { created, changed, unchanged } = questions;
  const lines = [
    `Questions: ${created.length} new, ${changed.length} changed, ${unchanged.length} unchanged`,
  ];
  if (changed.length > 0) lines.push(`Changed: ${changed.join(", ")}`);
  return [
    ...lines,
    ...listIds("New or changed", { ...written }),
    ...listIds("Deleted", deleted),
    ...listIds("Not in the file, left as they are", notInFile),
  ].join("\n");
}

function listIds(title: string, lists: Record<string, string[]>): string[] {
  return Object.entries(lists)
    .filter(([, ids]) => ids.length > 0)
    .map(([list, ids]) => `${title} (${list}): ${ids.join(", ")}`);
}

function describeError(error: Error): string {
  if (error instanceof ImportRejectedError) return error.message;
  // Drizzle's own message repeats the whole query: the reason is in the cause.
  const reason = error instanceof DrizzleQueryError && error.cause ? error.cause : error;
  return `Nothing was imported: ${reason.message || (reason as NodeJS.ErrnoException).code}`;
}

function fail(lines: string[]): never {
  console.error(lines.join("\n"));
  process.exit(1);
}

main().then(
  // Explicit, because the connection pool would keep the process waiting.
  () => process.exit(0),
  (error: Error) => fail([describeError(error)]),
);
