import { Redis } from "@upstash/redis";

/* Where synced progress is kept on the server. Upstash Redis in
   production (the Vercel integration sets the KV_* variables, a database
   created on upstash.com the UPSTASH_* ones); an in-memory map for local
   development, which is lost on restart. */
export interface SyncStore {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: unknown) => Promise<void>;
}

/** A synced profile is dropped after this long without any device syncing. */
const TTL_SECONDS = 400 * 24 * 60 * 60;

function upstash(url: string, token: string): SyncStore {
  const redis = new Redis({ url, token });
  return {
    get: key => redis.get<unknown>(key),
    set: async (key, value) => {
      await redis.set(key, value, { ex: TTL_SECONDS });
    },
  };
}

function memory(): SyncStore {
  const g = globalThis as { __certprepSync?: Map<string, unknown> };
  const map = (g.__certprepSync ??= new Map());
  return {
    get: async key => map.get(key) ?? null,
    set: async (key, value) => {
      map.set(key, value);
    },
  };
}

/* Vercel lets you choose a prefix when connecting a database, so the
   variables may be KV_REST_API_URL, STORAGE_KV_REST_API_URL, and so on.
   Accept any name ending in a known suffix, with its matching token. */
const PAIRS = [
  ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
  ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
] as const;

export function findCredentials(
  env: Record<string, string | undefined>,
): { url: string; token: string } | null {
  for (const [urlSuffix, tokenSuffix] of PAIRS) {
    for (const name of Object.keys(env).sort()) {
      if (!name.endsWith(urlSuffix)) continue;
      const url = env[name];
      const token = env[name.slice(0, -urlSuffix.length) + tokenSuffix];
      if (url && token) return { url, token };
    }
  }
  return null;
}

let store: SyncStore | undefined;

/** The configured store, or null when sync is not set up on this deployment. */
export function getSyncStore(): SyncStore | null {
  if (store) return store;
  const found = findCredentials(process.env);
  if (found) store = upstash(found.url, found.token);
  else if (process.env.SYNC_STORE === "memory" || process.env.NODE_ENV === "development")
    store = memory();
  return store ?? null;
}
