import { sql } from "drizzle-orm";
import { integer, pgTable } from "drizzle-orm/pg-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDatabase } from "../client";
import { createTestDatabase } from "../test-database";

const note = pgTable("note", { id: integer().primaryKey() });
const createNoteTable = sql`create table note (id integer primary key)`;

describe("createTestDatabase", () => {
  it("gives each caller its own database", async () => {
    const first = await createTestDatabase();
    const second = await createTestDatabase();
    await first.execute(createNoteTable);
    await second.execute(createNoteTable);
    await first.insert(note).values({ id: 1 });

    expect(await first.select().from(note)).toEqual([{ id: 1 }]);
    expect(await second.select().from(note)).toEqual([]);
  });

  it("undoes every write when a transaction fails", async () => {
    const db = await createTestDatabase();
    await db.execute(createNoteTable);

    const failing = db.transaction(async tx => {
      await tx.insert(note).values({ id: 1 });
      throw new Error("stop");
    });

    await expect(failing).rejects.toThrow("stop");
    expect(await db.select().from(note)).toEqual([]);
  });
});

describe("getDatabase", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("says which variable is missing", () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(() => getDatabase()).toThrow("DATABASE_URL");
  });
});
