"use client";

import { useState } from "react";
import type { SessionResult } from "@/types";
import { optionLetter, sameAnswer } from "@/lib/utils";
import { useBank } from "@/state/cert-context";

/** Maximum questions in a drill started from a concept chip. */
export const CONCEPT_DRILL = 12;

export function Result({
  payload,
  onRedo,
  onHome,
  onDrill,
  onConcept,
}: {
  payload: SessionResult;
  onRedo: () => void;
  onHome: () => void;
  onDrill: (ids: string[]) => void;
  onConcept: (label: string) => void;
}) {
  const { cert, conceptIndex } = useBank();
  const { set, picked, flags } = payload;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const rows = set.map(q => ({
    q,
    sel: picked[q.id] || [],
    ok: sameAnswer(picked[q.id] || [], q.a),
  }));
  const correct = rows.filter(r => r.ok).length;
  const pct = Math.round((correct / set.length) * 100);
  const passed = pct >= cert.passMark;
  const per = cert.domains
    .map(d => {
      const sub = rows.filter(r => r.q.d === d.key);
      return { d, seen: sub.length, correct: sub.filter(r => r.ok).length };
    })
    .filter(x => x.seen);
  const wrong = rows.filter(r => !r.ok);
  const anyFlag = Object.values(flags).some(Boolean);
  const ordered = [...rows].sort((a, b) =>
    a.ok === b.ok ? (flags[b.q.id] ? 1 : 0) - (flags[a.q.id] ? 1 : 0) : a.ok ? 1 : -1,
  );

  return (
    <div className="ep-result">
      <div className="ep-card ep-score">
        <div className="ep-eyebrow">Session result</div>
        <div className="ep-score-row">
          <div className="ep-score-num ep-mono">
            {pct}
            <span>%</span>
          </div>
          <div className="ep-score-side">
            <div className={`ep-verdict ${passed ? "ep-verdict-ok" : "ep-verdict-no"}`}>
              {passed ? "Above the bar" : "Below the bar"}
            </div>
            <p className="ep-score-note">
              {correct} correct out of {set.length}. {cert.exam.scoringNote}: {cert.passMark}% is
              only a conservative practice benchmark.
              {passed
                ? ` With this margin, move on to full ${cert.exam.questions}-question sets.`
                : " Scoring is compensatory, but the fastest way to lift it is to work on your weakest domains."}
            </p>
          </div>
        </div>
        <div className="ep-score-doms">
          {per.map(p => (
            <div key={p.d.key} className="ep-score-dom">
              <span className="ep-mono" style={{ color: p.d.tint }}>
                {p.d.label}
              </span>
              <strong className="ep-mono">{Math.round((p.correct / p.seen) * 100)}%</strong>
              <span className="ep-hint ep-mono">
                {p.correct}/{p.seen}
              </span>
            </div>
          ))}
        </div>
        <div className="ep-actions">
          {wrong.length > 0 && (
            <button className="ep-btn" onClick={() => onDrill(wrong.map(r => r.q.id))}>
              Drill the {wrong.length} you missed
            </button>
          )}
          <button className="ep-ghost ep-mono" onClick={onRedo}>
            New session
          </button>
          <button className="ep-ghost ep-mono" onClick={onHome}>
            Back to console
          </button>
        </div>
      </div>

      <div className="ep-eyebrow ep-review-h">
        Review · {wrong.length} to revisit{anyFlag ? " · flagged ones first" : ""}
      </div>
      {ordered.map(r => {
        const task = cert.tasks[r.q.id];
        return (
          <div key={r.q.id} className={`ep-card ep-rev ${r.ok ? "" : "ep-rev-no"}`}>
            <button
              className="ep-rev-head"
              onClick={() => setOpen(o => ({ ...o, [r.q.id]: !o[r.q.id] }))}
            >
              <span className={`ep-mono ep-rev-tag ${r.ok ? "ep-tag-ok" : "ep-tag-no"}`}>
                {r.ok ? "correct" : "missed"}
              </span>
              <span className="ep-rev-q">{r.q.q}</span>
              <span className="ep-mono ep-rev-caret">{open[r.q.id] ? "−" : "+"}</span>
            </button>
            {open[r.q.id] && (
              <div className="ep-rev-body">
                {r.q.o.map((o, idx) => (
                  <div
                    key={idx}
                    className={`ep-rev-opt ${r.q.a.includes(idx) ? "ep-rev-opt-right" : ""} ${r.sel.includes(idx) && !r.q.a.includes(idx) ? "ep-rev-opt-wrong" : ""}`}
                  >
                    <span className="ep-mono">{optionLetter(idx)}</span>
                    {o}
                    {r.sel.includes(idx) && <em className="ep-mono"> ← your answer</em>}
                  </div>
                ))}
                <p className="ep-rev-expl">{r.q.e}</p>
                <div className="ep-key">
                  <span className="ep-mono">rule of thumb</span>
                  {r.q.k}
                </div>
                {!r.ok && (
                  <div className="ep-deeper">
                    <div className="ep-eyebrow">Go deeper</div>
                    <p className="ep-hint">
                      {task ? `Task ${task} · ${cert.taskLabels[task] || ""}. ` : ""}
                      This question is now a flashcard in your spaced repetition deck.
                    </p>
                    <div className="ep-conceptchips">
                      {(conceptIndex.byId[r.q.id] || []).map(label => (
                        <button key={label} className="ep-chip" onClick={() => onConcept(label)}>
                          {label} · drill{" "}
                          {Math.min((conceptIndex.byConcept[label] || []).length, CONCEPT_DRILL)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
