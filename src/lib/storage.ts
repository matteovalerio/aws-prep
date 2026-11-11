import type { Progress } from "@/types";
import { EMPTY_PROGRESS } from "./progress";

/* Progress lives in the browser's localStorage, one key per
   certification, behind a tiny external store so that React reads it
   with useSyncExternalStore and other tabs stay in sync. Swapping this
   file for a remote backend would not touch the rest of the app. */
export interface ProgressStore {
  get: () => Progress;
  set: (next: Progress) => void;
  clear: () => void;
  subscribe: (listener: () => void) => () => void;
}

export const storageKey = (certId: string): string => `certprep:${certId}:progress`;

function read(key: string): Progress {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return EMPTY_PROGRESS;
    const p = JSON.parse(raw);
    return { hist: p.hist || {}, srs: p.srs || {}, logs: p.logs || [], exam: p.exam || null };
  } catch {
    /* first session, private mode or corrupted entry: start empty */
    return EMPTY_PROGRESS;
  }
}

function createStore(certId: string): ProgressStore {
  const key = storageKey(certId);
  const listeners = new Set<() => void>();
  let state: Progress | null = null;
  const emit = () => listeners.forEach((l) => l());

  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    state = read(key);
    emit();
  };

  return {
    get: () => (state ??= read(key)),
    set: (next) => {
      state = next;
      try { window.localStorage.setItem(key, JSON.stringify(next)); } catch { /* progress stays in this session only */ }
      emit();
    },
    clear: () => {
      state = EMPTY_PROGRESS;
      try { window.localStorage.removeItem(key); } catch { /* nothing to delete */ }
      emit();
    },
    subscribe: (listener) => {
      if (!listeners.size) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", onStorage);
      };
    },
  };
}

const stores = new Map<string, ProgressStore>();

export function progressStore(certId: string): ProgressStore {
  let s = stores.get(certId);
  if (!s) { s = createStore(certId); stores.set(certId, s); }
  return s;
}
