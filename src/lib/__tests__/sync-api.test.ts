import { beforeAll, describe, expect, it } from "vitest";
import { findCredentials } from "@/server/sync-store";
import type { Progress } from "@/types";

const KEY_A = "A".repeat(43),
  KEY_B = "B".repeat(43);
let PUT: typeof import("@/app/api/sync/[cert]/route").PUT;

beforeAll(async () => {
  process.env.SYNC_STORE = "memory";
  ({ PUT } = await import("@/app/api/sync/[cert]/route"));
});

const call = (cert: string, key: string | null, body: unknown) =>
  PUT(
    new Request(`http://test/api/sync/${cert}`, {
      method: "PUT",
      headers: key ? { authorization: `Bearer ${key}` } : {},
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ cert }) },
  );

const one = (id: string): Progress => ({
  hist: { [id]: { seen: 1, correct: 1, lapses: 0, streak: 1, wrong: false } },
  srs: {},
  logs: [],
  exam: null,
});

describe("PUT /api/sync/:cert", () => {
  it("merges devices that share a key and isolates other keys", async () => {
    expect(Object.keys((await (await call("saa-c03", KEY_A, one("s01"))).json()).hist)).toEqual([
      "s01",
    ]);
    const second = await (await call("saa-c03", KEY_A, one("r01"))).json();
    expect(Object.keys(second.hist).sort()).toEqual(["r01", "s01"]);
    expect((await (await call("saa-c03", KEY_B, {})).json()).hist).toEqual({});
  });

  it("settles on the detailed copy of a session imported without its breakdown", async () => {
    const key = "C".repeat(43);
    const session = { t: 120000, mode: "practice", n: 1, pct: 100 } as const;
    const imported: Progress = { ...one("s01"), logs: [session] };
    const original: Progress = {
      ...one("s01"),
      logs: [{ ...session, tasks: { "1.1": { seen: 1, correct: 1 } } }],
    };
    await call("saa-c03", key, imported);
    expect(await (await call("saa-c03", key, original)).json()).toEqual(original);
    expect(await (await call("saa-c03", key, imported)).json()).toEqual(original);
  });

  it("propagates a reset", async () => {
    await call("saa-c03", KEY_A, one("s02"));
    const reset = await (
      await call("saa-c03", KEY_A, { hist: {}, srs: {}, logs: [], exam: null, gen: 1 })
    ).json();
    expect(reset).toEqual({ hist: {}, srs: {}, logs: [], exam: null, gen: 1 });
    expect((await (await call("saa-c03", KEY_A, one("s03"))).json()).hist).toEqual({});
  });

  it("rejects bad requests", async () => {
    expect((await call("nope", KEY_A, {})).status).toBe(404);
    expect((await call("saa-c03", null, {})).status).toBe(401);
    expect((await call("saa-c03", "short", {})).status).toBe(401);
    expect((await call("saa-c03", KEY_A, "{not json")).status).toBe(400);
    expect((await call("saa-c03", KEY_A, "x".repeat(600_000))).status).toBe(413);
  });
});

describe("findCredentials", () => {
  it("accepts both naming schemes, with or without a prefix", () => {
    expect(findCredentials({ KV_REST_API_URL: "u", KV_REST_API_TOKEN: "t" })).toEqual({
      url: "u",
      token: "t",
    });
    expect(findCredentials({ UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t" })).toEqual(
      { url: "u", token: "t" },
    );
    expect(
      findCredentials({
        STORAGE_KV_REST_API_URL: "u",
        STORAGE_KV_REST_API_TOKEN: "t",
        STORAGE_KV_REST_API_READ_ONLY_TOKEN: "r",
      }),
    ).toEqual({ url: "u", token: "t" });
  });

  it("needs both the URL and its token", () => {
    expect(findCredentials({ KV_REST_API_URL: "u", OTHER_KV_REST_API_TOKEN: "t" })).toBeNull();
    expect(findCredentials({ REDIS_URL: "redis://x" })).toBeNull();
  });
});
