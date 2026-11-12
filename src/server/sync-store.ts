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
    get: (key) => redis.get<unknown>(key),
    set: async (key, value) => { await redis.set(key, value, { ex: TTL_SECONDS }); },
  };
}

function memory(): SyncStore {
  const g = globalThis as { __certprepSync?: Map<string, unknown> };
  const map = (g.__certprepSync ??= new Map());
  return {
    get: async (key) => map.get(key) ?? null,
    set: async (key, value) => { map.set(key, value); },
  };
}

let store: SyncStore | null | undefined;

/** The configured store, or null when sync is not set up on this deployment. */
export function getSyncStore(): SyncStore | null {
  if (store !== undefined) return store;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) store = upstash(url, token);
  else if (process.env.SYNC_STORE === "memory" || process.env.NODE_ENV === "development") store = memory();
  else store = null;
  return store;
}
