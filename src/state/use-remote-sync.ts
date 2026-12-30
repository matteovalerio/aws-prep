import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { canonical, sanitizeProgress } from "@/lib/progress";
import type { ProgressStore } from "@/lib/storage";
import { generateSyncKey, isSyncKey, syncKeyStore } from "@/lib/sync-key";
import { mergeProgress } from "@/lib/transfer";
import type { Progress } from "@/types";

export type SyncStatus =
  | "off" // no key on this device
  | "idle" // key set, nothing sent yet
  | "syncing"
  | "synced"
  | "offline" // network or server error: retried automatically
  | "unavailable" // the server has no sync storage configured
  | "rejected"; // the server refused the key or the payload

export interface RemoteSync {
  key: string | null;
  status: SyncStatus;
  /** Time of the last successful sync, if any. */
  syncedAt: number | null;
  /** Creates a key and starts syncing this device. */
  enable: () => void;
  /** Joins an existing key from another device. Returns false if it is malformed. */
  connect: (key: string) => boolean;
  /** Stops syncing this device. Local and server copies are kept. */
  disconnect: () => void;
  syncNow: () => void;
}

const DEBOUNCE_MS = 1200;
const RETRY_MS = 30_000;
const noKey = () => null;

/* Keeps the local progress merged with the server copy. One PUT sends
   the local state and receives the merge of both sides; because merging
   is convergent, devices can sync in any order, offline edits included.
   Runs after every change (debounced), on load and when the tab regains
   focus. */
export function useRemoteSync(
  certId: string,
  store: ProgressStore,
  progress: Progress,
): RemoteSync {
  const key = useSyncExternalStore(syncKeyStore.subscribe, syncKeyStore.get, noKey);
  const [state, setState] = useState<{
    status: Exclude<SyncStatus, "off">;
    syncedAt: number | null;
  }>({ status: "idle", syncedAt: null });
  const busy = useRef(false);
  /* what the server is known to hold, to skip requests that would change nothing */
  const remote = useRef<string | null>(null);

  const push = useCallback(
    async (force = false) => {
      if (!key || busy.current) return;
      const body = canonical(store.get());
      if (!force && remote.current === key + body) return;
      busy.current = true;
      setState(s => ({ ...s, status: "syncing" }));
      let status: Exclude<SyncStatus, "off"> = "offline";
      try {
        const res = await fetch(`/api/sync/${certId}`, {
          method: "PUT",
          headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
          body,
        });
        if (res.ok) {
          const server = sanitizeProgress(await res.json());
          /* merge rather than overwrite: the learner may have answered meanwhile */
          const merged = mergeProgress(store.get(), server);
          if (canonical(merged) !== canonical(store.get())) store.set(merged);
          remote.current = key + canonical(server);
          status = "synced";
        } else if (res.status === 503) status = "unavailable";
        else if (res.status >= 400 && res.status < 500) status = "rejected";
      } catch {
        /* offline */
      }
      busy.current = false;
      setState(s => ({ status, syncedAt: status === "synced" ? Date.now() : s.syncedAt }));
    },
    [certId, key, store],
  );

  const { status } = state;
  useEffect(() => {
    if (!key || status === "syncing" || status === "unavailable" || status === "rejected") return;
    const t = setTimeout(() => void push(), status === "offline" ? RETRY_MS : DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [key, progress, status, push]);

  useEffect(() => {
    if (!key) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void push(true);
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key, push]);

  const switchKey = useCallback((next: string | null) => {
    remote.current = null;
    setState({ status: "idle", syncedAt: null });
    syncKeyStore.set(next);
  }, []);

  const { syncedAt } = state;
  return useMemo(
    () => ({
      key,
      status: key ? status : "off",
      syncedAt,
      enable: () => switchKey(generateSyncKey()),
      connect: (k: string) => {
        const clean = k.trim();
        if (!isSyncKey(clean)) return false;
        switchKey(clean);
        return true;
      },
      disconnect: () => switchKey(null),
      syncNow: () => void push(true),
    }),
    [key, status, syncedAt, switchKey, push],
  );
}
