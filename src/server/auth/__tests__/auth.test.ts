import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { user, verification } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import { getCurrentUser, requireAdmin, requireUser } from "../current-user";
import { ORIGIN, browserHeaders, createTestAuth, openLink, requestLink, signIn } from "./sign-in";

let db: Database;
let app: ReturnType<typeof createTestAuth>;

vi.mock("../auth", async original => ({
  ...(await original<typeof import("../auth")>()),
  getAuth: () => app.auth,
}));

beforeAll(async () => {
  db = await createTestDatabase();
});

beforeEach(async () => {
  await db.delete(user);
  await db.delete(verification);
  app = createTestAuth(db);
});

const findUser = async (email: string) =>
  (await db.select().from(user).where(eq(user.email, email)))[0];

describe("sign-in link", () => {
  it("creates a student the first time and finds the same account from a second device", async () => {
    const laptop = await signIn(app, "ada@example.com");
    const phone = await signIn(app, "Ada@Example.com");

    const onLaptop = await getCurrentUser(laptop);
    expect(onLaptop).toMatchObject({ email: "ada@example.com", role: "student" });
    expect(await getCurrentUser(phone)).toEqual(onLaptop);
    expect(laptop.get("cookie")).not.toBe(phone.get("cookie"));
  });

  it("works only once", async () => {
    await requestLink(app.auth, "ada@example.com");
    await openLink(app.auth, app.outbox[0]);
    const second = await openLink(app.auth, app.outbox[0]);

    expect(second.headers.get("location")).toContain("error=INVALID_TOKEN");
    expect(second.headers.getSetCookie()).toEqual([]);
  });

  it("expires after 15 minutes", async () => {
    await requestLink(app.auth, "ada@example.com");
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 16 * 60_000 });
    try {
      const late = await openLink(app.auth, app.outbox[0]);
      expect(late.headers.get("location")).toContain("error=INVALID_TOKEN");
    } finally {
      vi.useRealTimers();
    }
    expect(await findUser("ada@example.com")).toBeUndefined();
  });

  it("keeps only a hash of the token in the database", async () => {
    await requestLink(app.auth, "ada@example.com");
    const token = new URL(app.outbox[0]).searchParams.get("token")!;
    const [saved] = await db.select().from(verification);

    expect(JSON.stringify(saved)).not.toContain(token);
  });

  it("refuses to send people to another site", async () => {
    const response = await requestLink(app.auth, "ada@example.com", {
      callbackURL: "https://evil.example",
    });
    expect(response.status).toBe(403);
    expect(app.outbox).toEqual([]);
  });
});

describe("sign-out", () => {
  it("ends the session on that device only", async () => {
    const laptop = await signIn(app, "ada@example.com");
    const phone = await signIn(app, "ada@example.com");
    const response = await app.auth.handler(
      new Request(`${ORIGIN}/api/auth/sign-out`, { method: "POST", headers: laptop }),
    );

    expect(response.status).toBe(200);
    expect(await getCurrentUser(laptop)).toBeNull();
    expect(await getCurrentUser(phone)).not.toBeNull();
  });
});

describe("roles", () => {
  it("rejects who is not signed in, or has a forged cookie", async () => {
    const forged = new Headers({ cookie: "better-auth.session_token=forged.signature" });
    await expect(requireUser(new Headers())).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(requireAdmin(new Headers())).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(requireUser(forged)).rejects.toMatchObject({ code: "unauthenticated" });
  });

  it("follows a role changed in the database without a new sign-in", async () => {
    const headers = await signIn(app, "ada@example.com");
    await expect(requireAdmin(headers)).rejects.toMatchObject({ code: "forbidden" });

    await db.update(user).set({ role: "admin" });
    expect(await requireAdmin(headers)).toMatchObject({ role: "admin" });

    await db.update(user).set({ role: "student" });
    await expect(requireAdmin(headers)).rejects.toMatchObject({ code: "forbidden" });
  });

  it("does not let a request choose the role", async () => {
    await requestLink(app.auth, "eve@example.com", { role: "admin", metadata: { role: "admin" } });
    const headers = browserHeaders(await openLink(app.auth, app.outbox[0]));
    headers.set("content-type", "application/json");
    await app.auth.handler(
      new Request(`${ORIGIN}/api/auth/update-user`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "Eve", role: "admin" }),
      }),
    );

    expect((await findUser("eve@example.com")).role).toBe("student");
  });
});
