import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestAuth, signIn } from "../../auth/__tests__/sign-in";
import { certification, user } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import { getActiveCertification, saveActiveCertification } from "../active-certification";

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
  await db.insert(certification).values({
    id: "demo-1",
    code: "DEMO-1",
    vendor: "Demo",
    locale: "en",
    name: "Demo",
    passMark: 70,
    examQuestions: 10,
    examMinutes: 20,
    mockLengths: [10],
    scoringNote: "",
    facts: "",
  });
});

beforeEach(async () => {
  await db.delete(user);
  getDatabase.mockReset().mockReturnValue(db);
});

describe("active certification", () => {
  it("follows the user on every device, and nobody else", async () => {
    await saveActiveCertification(await signIn(app, "ada@example.com"), "demo-1");

    expect(await getActiveCertification(await signIn(app, "ada@example.com"))).toBe("demo-1");
    expect(await getActiveCertification(await signIn(app, "bob@example.com"))).toBeNull();
  });

  it("needs no database when nobody is signed in", async () => {
    await saveActiveCertification(new Headers(), "demo-1");

    expect(await getActiveCertification(new Headers())).toBeNull();
    expect(getDatabase).not.toHaveBeenCalled();
  });
});
