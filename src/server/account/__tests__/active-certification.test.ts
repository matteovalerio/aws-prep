import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestAuth, signIn } from "../../auth/__tests__/sign-in";
import { certification, user } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import { getActiveCertification, saveActiveCertification } from "../active-certification";
import { PUT } from "@/app/api/active-certification/route";
import { certifications } from "@/certifications/registry";

const REGISTERED_ID = certifications[0].id;

let db: Database;
let app: ReturnType<typeof createTestAuth>;
const getDatabase = vi.hoisted(() => vi.fn<() => Database>());
const setCookie = vi.hoisted(() => vi.fn());

vi.mock("../../auth/auth", async original => ({
  ...(await original<typeof import("../../auth/auth")>()),
  getAuth: () => app.auth,
}));
vi.mock("../../db/client", () => ({ getDatabase }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: setCookie }) }));

beforeAll(async () => {
  db = await createTestDatabase();
  app = createTestAuth(db);
  await db.insert(certification).values({
    id: REGISTERED_ID,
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
  setCookie.mockReset();
  getDatabase.mockReset().mockReturnValue(db);
});

describe("active certification", () => {
  it("follows the user on every device, and nobody else", async () => {
    await saveActiveCertification(await signIn(app, "ada@example.com"), REGISTERED_ID);

    expect(await getActiveCertification(await signIn(app, "ada@example.com"))).toBe(REGISTERED_ID);
    expect(await getActiveCertification(await signIn(app, "bob@example.com"))).toBeNull();
  });

  it("needs no database when nobody is signed in", async () => {
    await saveActiveCertification(new Headers(), REGISTERED_ID);

    expect(await getActiveCertification(new Headers())).toBeNull();
    expect(getDatabase).not.toHaveBeenCalled();
  });
});

describe("PUT /api/active-certification", () => {
  const put = (body: unknown, headers = new Headers()) =>
    PUT(
      new Request("http://localhost/api/active-certification", {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
      }),
    );

  it("saves the choice in the browser and in the account", async () => {
    const response = await put(
      { certificationId: REGISTERED_ID },
      await signIn(app, "ada@example.com"),
    );

    expect(response.status).toBe(200);
    expect(setCookie).toHaveBeenCalledWith(
      "certprep_certification",
      REGISTERED_ID,
      expect.anything(),
    );
    expect(await getActiveCertification(await signIn(app, "ada@example.com"))).toBe(REGISTERED_ID);
  });

  it("saves only in the browser when nobody is signed in", async () => {
    expect((await put({ certificationId: REGISTERED_ID })).status).toBe(200);
    expect(setCookie).toHaveBeenCalledOnce();
    expect(getDatabase).not.toHaveBeenCalled();
  });

  it.each([{}, { certificationId: 1 }, { certificationId: "unknown" }])(
    "rejects %j without saving it",
    async body => {
      expect((await put(body)).status).toBe(400);
      expect(setCookie).not.toHaveBeenCalled();
    },
  );
});
