import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "@/app/api/preferences/route";
import { DEFAULT_PREFERENCES } from "@/lib/preferences";
import { ORIGIN, createTestAuth, signIn } from "../../auth/__tests__/sign-in";
import { certification, user } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";

const CERTIFICATION: typeof certification.$inferInsert = {
  id: "saa-c03",
  code: "SAA-C03",
  vendor: "AWS",
  locale: "en",
  name: "Solutions Architect Associate",
  passMark: 72,
  examQuestions: 65,
  examMinutes: 130,
  mockLengths: [65],
  scoringNote: "",
  facts: "",
};

let db: Database;
let app: ReturnType<typeof createTestAuth>;

vi.mock("../../auth/auth", async original => ({
  ...(await original<typeof import("../../auth/auth")>()),
  getAuth: () => app.auth,
}));
vi.mock("../../db/client", () => ({ getDatabase: () => db }));

beforeAll(async () => {
  db = await createTestDatabase();
  app = createTestAuth(db);
  await db.insert(certification).values([CERTIFICATION, { ...CERTIFICATION, id: "other" }]);
});

beforeEach(async () => {
  await db.delete(user);
});

const read = async (headers: Headers) =>
  (await GET(new Request(`${ORIGIN}/api/preferences`, { headers }))).json();

const update = (headers: Headers, body: unknown) =>
  PATCH(
    new Request(`${ORIGIN}/api/preferences`, {
      method: "PATCH",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("/api/preferences", () => {
  it("gives the defaults to a new user", async () => {
    expect(await read(await signIn(app, "ada@example.com"))).toEqual(DEFAULT_PREFERENCES);
  });

  it("shows on one device what was chosen on the other", async () => {
    const laptop = await signIn(app, "ada@example.com");
    const phone = await signIn(app, "ada@example.com");
    await update(laptop, { locale: "it", theme: "dark" });
    await update(phone, { activeCertificationId: CERTIFICATION.id });

    expect(await read(laptop)).toEqual({
      locale: "it",
      theme: "dark",
      activeCertificationId: CERTIFICATION.id,
      examDates: {},
    });
  });

  it("keeps one exam date per certification", async () => {
    const headers = await signIn(app, "ada@example.com");
    await update(headers, { examDates: { [CERTIFICATION.id]: "2027-01-21", other: "2027-03-01" } });
    await update(headers, { examDates: { [CERTIFICATION.id]: "2027-02-10" } });
    const response = await update(headers, { examDates: { other: null } });

    expect((await response.json()).examDates).toEqual({ [CERTIFICATION.id]: "2027-02-10" });
  });

  it("does not touch the settings of another user", async () => {
    const ada = await signIn(app, "ada@example.com");
    const bob = await signIn(app, "bob@example.com");
    const examDates = { [CERTIFICATION.id]: "2027-01-21" };
    await update(ada, { theme: "dark", examDates });
    await update(bob, { theme: "light", examDates: { [CERTIFICATION.id]: null } });

    expect(await read(ada)).toMatchObject({ theme: "dark", examDates });
  });

  it("answers 401 without a session", async () => {
    const response = await update(new Headers(), { theme: "dark" });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthenticated" });
    expect(await read(new Headers())).toEqual({ error: "unauthenticated" });
  });

  it.each([
    [{ theme: "blue" }, "theme"],
    [{ locale: "not a language" }, "locale"],
    [{ examDates: { "saa-c03": "2027-02-31" } }, "examDates.saa-c03"],
    [{ examDates: { "saa-c03": "0000-01-01" } }, "examDates.saa-c03"],
    [{ activeCertificationId: "" }, "activeCertificationId"],
    [{ activeCertificationId: "\u0000" }, "activeCertificationId"],
    [{ activeCertificationId: "missing" }, "activeCertificationId"],
    [{ examDates: { missing: null } }, "examDates.missing"],
    [{ userId: "someone-else" }, ""],
    ["not json", ""],
  ])("rejects %j", async (body, path) => {
    const response = await update(await signIn(app, "ada@example.com"), body);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_input", issues: [{ path }] });
  });

  it("saves nothing when part of the update is invalid", async () => {
    const headers = await signIn(app, "ada@example.com");
    await update(headers, { theme: "dark", activeCertificationId: "missing" });
    expect(await read(headers)).toEqual(DEFAULT_PREFERENCES);
  });

  it("answers 413 to an oversized body", async () => {
    const headers = await signIn(app, "ada@example.com");
    expect((await update(headers, { locale: "x".repeat(20_000) })).status).toBe(413);
  });
});
