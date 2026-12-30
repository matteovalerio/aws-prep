"use client";

import { useMemo } from "react";
import { useBank } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";

/** Weakest concepts, computed from the learner's own answer history. */
export function ConceptGaps({ onDrill }: { onDrill: (ids: string[]) => void }) {
  const { conceptIndex } = useBank();
  const { hist } = useProgress().progress;
  const rows = useMemo(() => {
    return Object.entries(conceptIndex.byConcept)
      .map(([label, ids]) => {
        let seen = 0,
          correct = 0;
        ids.forEach(id => {
          const h = hist[id];
          if (h?.seen) {
            seen += h.seen;
            correct += h.correct;
          }
        });
        return { label, ids, seen, correct, pct: seen ? correct / seen : 0 };
      })
      .filter(r => r.seen >= 3)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 6);
  }, [conceptIndex, hist]);

  if (!rows.length) return null;
  return (
    <div className="ep-card" style={{ marginTop: 18 }}>
      <div className="ep-eyebrow">Weakest concepts · from your answers, across domains</div>
      {rows.map(r => (
        <div key={r.label} className="ep-concept">
          <div className="ep-concept-main">
            <span className="ep-concept-name">{r.label}</span>
            <div className="ep-dbar-track">
              <div
                className="ep-dbar-fill"
                style={{
                  width: `${r.pct * 100}%`,
                  background: r.pct < 0.6 ? "var(--no)" : "var(--gold)",
                }}
              />
            </div>
          </div>
          <span className="ep-mono ep-concept-num">{Math.round(r.pct * 100)}%</span>
          <button className="ep-ghost ep-mono ep-concept-btn" onClick={() => onDrill(r.ids)}>
            Drill {r.ids.length}
          </button>
        </div>
      ))}
    </div>
  );
}
