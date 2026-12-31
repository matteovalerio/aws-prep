import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestAuth, signIn } from "../../auth/__tests__/sign-in";
import { session, user } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import { getAccountLocale, saveAccountLocale } from "../locale";

const HOUR = 60 * 60 * 1000;

let db: Database;
let app: ReturnType<typeof createTestAuth>;
const getDatabase = vi.hoisted(() => vi.fn<() => Database>());

vi.mock("../../auth/auth", async original => ({
  ...(await original<typeof import("../../auth/auth")>()),
  getAuth: () => app.auth,
}));
vi.mock("../../db/client", () => ({ getDatabase }));

beforeAll(async () => {
  db = await createTestDatabase();
  app = createTestAuth(db);
});

beforeEach(async () => {
  await db.delete(user);
  getDatabase.mockReset().mockReturnValue(db);
});

describe("account language", () => {
  it("is empty until the user chooses", async () => {
    expect(await getAccountLocale(await signIn(app, "ada@example.com"))).toBeNull();
  });

  it("follows the user on every device, and nobody else", async () => {
    await saveAccountLocale(await signIn(app, "ada@example.com"), "it");

    expect(await getAccountLocale(await signIn(app, "ada@example.com"))).toBe("it");
    expect(await getAccountLocale(await signIn(app, "bob@example.com"))).toBeNull();
  });

  it("needs no database when nobody is signed in", async () => {
    await saveAccountLocale(new Headers(), "it");

    expect(await getAccountLocale(new Headers())).toBeNull();
    expect(getDatabase).not.toHaveBeenCalled();
  });

  it("does not renew the session, because a page cannot renew its cookie", async () => {
    const headers = await signIn(app, "ada@example.com");
    const [{ id }] = await db.select().from(session);
    const expiresAt = new Date(Date.now() + HOUR);
    await db.update(session).set({ expiresAt }).where(eq(session.id, id));

    await getAccountLocale(headers);

    const [after] = await db.select().from(session);
    expect(after.expiresAt).toEqual(expiresAt);
  });
});
