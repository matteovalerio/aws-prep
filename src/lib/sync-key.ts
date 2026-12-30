/* The sync key is the only credential: a random 256-bit secret created in
   the browser. Whoever holds it can read and write that progress, so it
   is shown only on the sync page and the server stores just its hash.
   One key covers every certification. */

const STORAGE_KEY = "certprep:sync-key";

/** 32 random bytes, base64url: 43 characters. */
export const SYNC_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const isSyncKey = (v: unknown): v is string =>
  typeof v === "string" && SYNC_KEY_PATTERN.test(v);

export function generateSyncKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

const listeners = new Set<() => void>();
let cached: string | null | undefined;

const read = (): string | null => {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return isSyncKey(v) ? v : null;
  } catch {
    return null;
  }
};

const onStorage = (e: StorageEvent) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  cached = read();
  listeners.forEach(l => l());
};

/** Browser-wide sync key, as an external store for useSyncExternalStore. */
export const syncKeyStore = {
  get: (): string | null => (cached === undefined ? (cached = read()) : cached),
  set: (key: string | null): void => {
    cached = key;
    try {
      if (key) window.localStorage.setItem(STORAGE_KEY, key);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* the key then lasts for this visit only */
    }
    listeners.forEach(l => l());
  },
  subscribe: (listener: () => void): (() => void) => {
    if (!listeners.size) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) window.removeEventListener("storage", onStorage);
    };
  },
};
