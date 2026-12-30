"use client";

import { useMemo, useState } from "react";
import type { Question } from "@/types";
import { useBank } from "@/state/cert-context";
import { RunBar } from "./RunBar";

/** Every rule of thumb in the bank, searchable. */
export function CramSheet({ onHome }: { onHome: () => void }) {
  const { cert, domains } = useBank();
  const [term, setTerm] = useState("");
  const [dom, setDom] = useState("all");
  const groups = useMemo(() => {
    const t = term.trim().toLowerCase();
    const seen = new Set<string>();
    const out: Record<string, Question[]> = {};
    cert.questions.forEach(q => {
      if (dom !== "all" && q.d !== dom) return;
      if (t && !`${q.k} ${q.q}`.toLowerCase().includes(t)) return;
      if (seen.has(q.k)) return;
      seen.add(q.k);
      const key = cert.tasks[q.id] || "other";
      (out[key] = out[key] || []).push(q);
    });
    return out;
  }, [cert, term, dom]);
  const keys = Object.keys(groups).sort();
  const total = keys.reduce((a, k) => a + groups[k].length, 0);

  return (
    <div className="ep-cram">
      <RunBar onBack={onHome} right={<span className="ep-mono ep-clock">cram sheet</span>}>
        {total} rules
      </RunBar>
      <div className="ep-card">
        <div className="ep-eyebrow">Filter</div>
        <input
          className="ep-search ep-mono"
          value={term}
          placeholder="search a service or keyword…"
          onChange={e => setTerm(e.target.value)}
        />
        <div className="ep-chips">
          <button
            className={`ep-chip ${dom === "all" ? "ep-chip-on" : ""}`}
            onClick={() => setDom("all")}
          >
            all domains
          </button>
          {cert.domains.map(d => (
            <button
              key={d.key}
              className={`ep-chip ${dom === d.key ? "ep-chip-on" : ""}`}
              onClick={() => setDom(d.key)}
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="ep-hint">
          One line per distinct rule, grouped by task statement. This is the page to read the
          evening before.
        </p>
      </div>
      {keys.map(k => (
        <div key={k} className="ep-card ep-cramgroup">
          <div className="ep-eyebrow">
            {k === "other" ? "Unmapped" : `${k} · ${cert.taskLabels[k] || ""}`}
          </div>
          {groups[k].map(q => (
            <div key={q.id} className="ep-cramrow">
              <span className="ep-mono ep-cramdot" style={{ color: domains[q.d]?.tint }}>
                ■
              </span>
              <span>{q.k}</span>
            </div>
          ))}
        </div>
      ))}
      {!total && (
        <div className="ep-card">
          <p className="ep-sub">No rule matches that search.</p>
        </div>
      )}
    </div>
  );
}
