import type { Domain } from "@/types";
import type { DomainStats } from "@/lib/progress";

/* Signature visual: each sector's width is the domain's exam weight,
   its fill is the learner's accuracy. Works for any number of domains. */
export function DomainDial({
  domains,
  stats,
  size = 260,
}: {
  domains: Domain[];
  stats: DomainStats;
  size?: number;
}) {
  const cx = size / 2,
    cy = size / 2,
    rOut = size / 2 - 34,
    rIn = 34;
  const gap = 2.2;
  const arcs = domains.map((d, i) => {
    const before = domains.slice(0, i).reduce((a, x) => a + x.weight, 0);
    const a0 = (before / 100) * 360 + gap / 2;
    const a1 = ((before + d.weight) / 100) * 360 - gap / 2;
    const st = stats[d.key] || { seen: 0, correct: 0 };
    return {
      d,
      a0,
      a1,
      acc: st.seen ? st.correct / st.seen : 0,
      seen: st.seen,
      mid: (a0 + a1) / 2,
    };
  });

  /* rounded so that server and client markup match exactly */
  const pol = (r: number, ang: number): [number, number] => {
    const a = ((ang - 90) * Math.PI) / 180;
    return [
      Math.round((cx + r * Math.cos(a)) * 100) / 100,
      Math.round((cy + r * Math.sin(a)) * 100) / 100,
    ];
  };
  const sector = (r0: number, r1: number, a0: number, a1: number) => {
    const [x0, y0] = pol(r1, a0),
      [x1, y1] = pol(r1, a1);
    const [x2, y2] = pol(r0, a1),
      [x3, y3] = pol(r0, a0);
    const laf = a1 - a0 > 180 ? 1 : 0;
    return `M ${x0} ${y0} A ${r1} ${r1} 0 ${laf} 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 ${laf} 0 ${x3} ${y3} Z`;
  };

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="ep-dial"
      role="img"
      aria-label="Accuracy by exam domain"
    >
      {[0.25, 0.5, 0.75, 1].map(t => (
        <circle key={t} cx={cx} cy={cy} r={rIn + (rOut - rIn) * t} className="ep-dial-grid" />
      ))}
      {arcs.map(a => {
        const [lx, ly] = pol(rOut + 16, a.mid);
        const anchor = a.mid > 180 ? "end" : a.mid === 180 || a.mid === 0 ? "middle" : "start";
        return (
          <g key={a.d.key}>
            <path d={sector(rIn, rOut, a.a0, a.a1)} className="ep-dial-track" />
            {a.seen > 0 && (
              <path
                d={sector(rIn, rIn + (rOut - rIn) * Math.max(a.acc, 0.03), a.a0, a.a1)}
                fill={a.d.tint}
                className="ep-dial-fill"
              />
            )}
            <text
              x={lx}
              y={ly}
              className="ep-dial-label"
              textAnchor={anchor}
              dominantBaseline="middle"
            >
              {a.d.label.toUpperCase()}
            </text>
            <text
              x={lx}
              y={ly + 12}
              className="ep-dial-val"
              textAnchor={anchor}
              dominantBaseline="middle"
            >
              {a.seen ? `${Math.round(a.acc * 100)}%` : "—"}
            </text>
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={rIn - 4} className="ep-dial-hub" />
    </svg>
  );
}
