import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/[...all]/route";
import { createTestDatabase } from "../../db/test-database";
import { getCurrentUser } from "../current-user";
import { ORIGIN, createTestAuth, signIn } from "./sign-in";

let app: ReturnType<typeof createTestAuth>;

vi.mock("../auth", async original => ({
  ...(await original<typeof import("../auth")>()),
  getAuth: () => app.auth,
}));

beforeAll(async () => {
  app = createTestAuth(await createTestDatabase());
});

const signOut = (headers: Headers) =>
  POST(new Request(`${ORIGIN}/api/auth/sign-out`, { method: "POST", headers }));

describe("POST /api/auth/*", () => {
  it("signs out, but not on behalf of another site", async () => {
    const headers = await signIn(app, "ada@example.com");
    const fromElsewhere = new Headers(headers);
    fromElsewhere.set("origin", "https://evil.example");

    expect((await signOut(fromElsewhere)).status).toBe(403);
    expect(await getCurrentUser(headers)).not.toBeNull();
    expect((await signOut(headers)).status).toBe(200);
    expect(await getCurrentUser(headers)).toBeNull();
  });

  it("answers 413 to an oversized body, before sending any email", async () => {
    const emailsBefore = app.outbox.length;
    const response = await POST(
      new Request(`${ORIGIN}/api/auth/sign-in/magic-link`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: ORIGIN },
        body: JSON.stringify({ email: "big@example.com", name: "x".repeat(20_000) }),
      }),
    );
    expect(response.status).toBe(413);
    expect(app.outbox).toHaveLength(emailsBefore);
  });
});
