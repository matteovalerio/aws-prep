"use client";

import { useMemo, useState } from "react";
import { WrongCertificationError, packProgress, unpackProgress } from "@/lib/transfer";
import { useBank } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";
import { RunBar } from "./RunBar";

/** Backup and move progress between browsers with a copy-paste transfer code. */
export function Sync({ onHome }: { onHome: () => void }) {
  const { cert } = useBank();
  const { progress, applyProgress } = useProgress();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const exported = useMemo(() => JSON.stringify(packProgress(cert.id, progress)), [cert.id, progress]);
  const answered = Object.keys(progress.hist).length;
  const cards = Object.keys(progress.srs).length;

  const applyCode = (mode: "merge" | "replace") => {
    try {
      const incoming = unpackProgress(JSON.parse(code.trim()), cert.id);
      applyProgress(incoming, mode);
      setMsg({ ok: true, t: `${mode === "merge" ? "Merged" : "Replaced with"} ${Object.keys(incoming.hist).length} question records.` });
    } catch (e) {
      setMsg({
        ok: false,
        t: e instanceof WrongCertificationError
          ? `That code was exported from another certification (${e.found}), not ${cert.code}.`
          : "That code could not be read. Paste the whole line, from the first brace to the last.",
      });
    }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(exported); setMsg({ ok: true, t: "Code copied to the clipboard." }); }
    catch { setMsg({ ok: false, t: "Copy was blocked. Click the box to select it, then copy manually." }); }
  };

  return (
    <div className="ep-cram">
      <RunBar onBack={onHome} backLabel="← Console" right={<span className="ep-mono ep-clock">sync</span>}>
        {answered} questions · {cards} cards tracked
      </RunBar>

      {msg && <div className={`ep-card ep-syncmsg ${msg.ok ? "ep-syncmsg-ok" : "ep-syncmsg-no"}`}>{msg.t}</div>}

      <div className="ep-card ep-qcard">
        <div className="ep-eyebrow">Transfer code · {cert.code}</div>
        <p className="ep-sub">
          Progress is stored in this browser only. Copy this code and paste it into the same screen on
          another browser or device: it carries your answer history, the spaced repetition schedule,
          your recent sessions and your exam date. Keep a copy as a backup, too.
        </p>
        <textarea className="ep-search ep-mono ep-codebox" readOnly value={exported} aria-label="Your transfer code"
          onClick={(e) => e.currentTarget.select()} />
        <div className="ep-actions">
          <button className="ep-btn" onClick={copy}>Copy code</button>
        </div>

        <div className="ep-eyebrow" style={{ marginTop: 22 }}>Paste a code from another browser</div>
        <textarea className="ep-search ep-mono ep-codebox" placeholder='{"v":2,"h":"s01:3.2…"}' aria-label="Transfer code to import"
          value={code} onChange={(e) => setCode(e.target.value)} />
        <div className="ep-actions">
          <button className="ep-btn" disabled={!code.trim()} onClick={() => applyCode("merge")}>Merge into this browser</button>
          <button className="ep-ghost ep-mono" disabled={!code.trim()} onClick={() => applyCode("replace")}>Replace instead</button>
        </div>
        <p className="ep-hint">Merge keeps the stronger of the two records per question and the more advanced card schedule, so importing the same code twice changes nothing. Replace discards what is in this browser.</p>
      </div>
    </div>
  );
}
