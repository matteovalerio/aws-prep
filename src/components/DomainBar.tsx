import type { Domain } from "@/types";

/** Per-domain accuracy bar, with the practice benchmark marked. */
export function DomainBar({
  domain,
  correct,
  seen,
  passMark,
}: {
  domain: Domain;
  correct: number;
  seen: number;
  passMark: number;
}) {
  const pct = seen ? Math.round((correct / seen) * 100) : 0;
  return (
    <div className="ep-dbar">
      <div className="ep-dbar-top">
        <span className="ep-dbar-name">{domain.full}</span>
        <span className="ep-mono ep-dbar-num">{seen ? `${pct}%` : "n/a"}</span>
      </div>
      <div className="ep-dbar-track">
        <div className="ep-dbar-fill" style={{ width: `${pct}%`, background: domain.tint }} />
        <div className="ep-dbar-mark" style={{ left: `${passMark}%` }} />
      </div>
      <div className="ep-dbar-meta ep-mono">
        exam weight {domain.weight}% · {correct}/{seen} correct
      </div>
    </div>
  );
}
