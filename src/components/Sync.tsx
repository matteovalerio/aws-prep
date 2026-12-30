"use client";

import { useMemo, useState } from "react";
import { WrongCertificationError, packProgress, unpackProgress } from "@/lib/transfer";
import { useBank } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";
import type { SyncStatus } from "@/state/use-remote-sync";
import { RunBar } from "./RunBar";

const STATUS: Record<SyncStatus, string> = {
  off: "off",
  idle: "connecting…",
  syncing: "syncing…",
  synced: "up to date",
  offline: "offline · changes are kept here and sent when the connection is back",
  unavailable: "not available · this server has no sync storage configured",
  rejected: "refused by the server · check the key",
};

/** Automatic sync across devices with a sync key, plus a manual transfer code as backup. */
export function Sync({ onHome }: { onHome: () => void }) {
  const { cert } = useBank();
  const { progress, applyProgress, sync } = useProgress();
  const [code, setCode] = useState("");
  const [joinKey, setJoinKey] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const exported = useMemo(
    () => JSON.stringify(packProgress(cert.id, progress)),
    [cert.id, progress],
  );
  const answered = Object.keys(progress.hist).length;
  const cards = Object.keys(progress.srs).length;

  const applyCode = (mode: "merge" | "replace") => {
    try {
      const incoming = unpackProgress(JSON.parse(code.trim()), cert.id);
      applyProgress(incoming, mode);
      setMsg({
        ok: true,
        t: `${mode === "merge" ? "Merged" : "Replaced with"} ${Object.keys(incoming.hist).length} question records.`,
      });
    } catch (e) {
      setMsg({
        ok: false,
        t:
          e instanceof WrongCertificationError
            ? `That code was exported from another certification (${e.found}), not ${cert.code}.`
            : "That code could not be read. Paste the whole line, from the first brace to the last.",
      });
    }
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMsg({ ok: true, t: `${what} copied to the clipboard.` });
    } catch {
      setMsg({ ok: false, t: "Copy was blocked. Click the box to select it, then copy manually." });
    }
  };

  const join = () => {
    if (sync.connect(joinKey)) {
      setJoinKey("");
      setMsg({ ok: true, t: "Connected. This device now merges with the others." });
    } else
      setMsg({
        ok: false,
        t: "That is not a sync key. Copy the whole key from the other device: 43 characters.",
      });
  };
  const bad =
    sync.status === "offline" || sync.status === "unavailable" || sync.status === "rejected";

  return (
    <div className="ep-cram">
      <RunBar
        onBack={onHome}
        backLabel="← Console"
        right={<span className="ep-mono ep-clock">sync</span>}
      >
        {answered} questions · {cards} cards tracked
      </RunBar>

      {msg && (
        <div className={`ep-card ep-syncmsg ${msg.ok ? "ep-syncmsg-ok" : "ep-syncmsg-no"}`}>
          {msg.t}
        </div>
      )}

      <div className="ep-card ep-qcard">
        <div className="ep-eyebrow">Automatic sync · all certifications</div>
        {sync.key ? (
          <>
            <p className="ep-sub">
              This device syncs on its own after every answer and whenever you come back to it. To
              add another device, open this page there and paste the key below.
            </p>
            <input
              className="ep-search ep-mono"
              readOnly
              value={sync.key}
              aria-label="Your sync key"
              onClick={e => e.currentTarget.select()}
            />
            <p
              className="ep-hint"
              style={{
                color: bad ? "var(--no)" : sync.status === "synced" ? "var(--ok)" : undefined,
              }}
            >
              Status: {STATUS[sync.status]}
              {sync.syncedAt
                ? ` · last synced ${new Date(sync.syncedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                : ""}
            </p>
            <div className="ep-actions">
              <button className="ep-btn" onClick={() => copy(sync.key!, "Sync key")}>
                Copy key
              </button>
              <button
                className="ep-ghost ep-mono"
                onClick={sync.syncNow}
                disabled={sync.status === "syncing"}
              >
                Sync now
              </button>
              <button className="ep-ghost ep-mono" onClick={sync.disconnect}>
                Disconnect this device
              </button>
            </div>
            <p className="ep-hint">
              The key is the only credential: anyone who has it can read and change this progress,
              so treat it like a password. Disconnecting keeps the progress on this device and on
              the server.
            </p>
          </>
        ) : (
          <>
            <p className="ep-sub">
              Without sync, progress stays in this browser only. Turn it on to keep every device up
              to date automatically: no account, just a secret key that you paste once on each
              device.
            </p>
            <div className="ep-actions">
              <button className="ep-btn" onClick={sync.enable}>
                Turn on sync
              </button>
            </div>
            <div className="ep-eyebrow" style={{ marginTop: 22 }}>
              Already syncing on another device?
            </div>
            <input
              className="ep-search ep-mono"
              value={joinKey}
              placeholder="paste the sync key from the other device"
              aria-label="Sync key from another device"
              onChange={e => setJoinKey(e.target.value)}
            />
            <div className="ep-actions" style={{ marginTop: 0 }}>
              <button className="ep-btn" disabled={!joinKey.trim()} onClick={join}>
                Connect this device
              </button>
            </div>
            <p className="ep-hint">
              Connecting merges what is on this device with what is on the others. Nothing is lost.
            </p>
          </>
        )}
      </div>

      <div className="ep-card ep-qcard" style={{ marginTop: 12 }}>
        <div className="ep-eyebrow">Manual backup · transfer code · {cert.code}</div>
        <p className="ep-sub">
          A copy-paste snapshot of this certification: answer history, spaced repetition schedule,
          recent sessions and exam date. Useful as a backup, or to move progress without turning
          sync on.
        </p>
        <textarea
          className="ep-search ep-mono ep-codebox"
          readOnly
          value={exported}
          aria-label="Your transfer code"
          onClick={e => e.currentTarget.select()}
        />
        <div className="ep-actions">
          <button className="ep-btn" onClick={() => copy(exported, "Code")}>
            Copy code
          </button>
        </div>

        <div className="ep-eyebrow" style={{ marginTop: 22 }}>
          Paste a code
        </div>
        <textarea
          className="ep-search ep-mono ep-codebox"
          placeholder='{"v":2,"h":"s01:3.2…"}'
          aria-label="Transfer code to import"
          value={code}
          onChange={e => setCode(e.target.value)}
        />
        <div className="ep-actions">
          <button className="ep-btn" disabled={!code.trim()} onClick={() => applyCode("merge")}>
            Merge
          </button>
          <button
            className="ep-ghost ep-mono"
            disabled={!code.trim()}
            onClick={() => applyCode("replace")}
          >
            Replace instead
          </button>
        </div>
        <p className="ep-hint">
          Merge keeps the higher counts per question, the streak from the copy with more answers and
          the more advanced card schedule, so importing the same code twice changes nothing. Replace
          discards the current progress{sync.key ? ", on every synced device" : ""}.
        </p>
      </div>
    </div>
  );
}
