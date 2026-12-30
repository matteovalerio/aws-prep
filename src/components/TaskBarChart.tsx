import type { Domain } from "@/types";
import type { TaskStat } from "@/lib/plan";
import { taskDomain } from "@/lib/progress";

/* Validated categorical pair (dark surface #141C2C): blue for coverage, orange for
   accuracy. node scripts/validate_palette.js "#3987e5,#d95926" --mode dark
   --surface "#141C2C" -> all checks pass (worst adjacent CVD deltaE 26.8, normal-
   vision 31.8). Status green (--ok) is reserved for the "covered" mark only. */
const COVERAGE = "#3987e5";
const ACCURACY = "#d95926";

const ROW_H = 20;
const HEAD_H = 15;
const BAR_H = 6;
const GAP = 1;
const PLOT_X = 32;
const PLOT_W = 220;
const LABEL_X = PLOT_X + PLOT_W + 8;

/* one rounded corner pair (the data end), square at the baseline, per the bar mark spec */
const roundedBar = (x: number, y: number, w: number, h: number, r: number): string => {
  if (w <= 0) return "";
  const rr = Math.min(r, w);
  return (
    `M${x} ${y} L${x + w - rr} ${y} Q${x + w} ${y} ${x + w} ${y + rr} L${x + w} ${y + h - rr} ` +
    `Q${x + w} ${y + h} ${x + w - rr} ${y + h} L${x} ${y + h} Z`
  );
};

/** Horizontal grouped bar chart: coverage vs accuracy for every official task
    statement, grouped by exam domain. Read-only summary — drilling into a task
    still happens from the existing task-pip grid, which also doubles as this
    chart's table-view twin (every value here is already spelled out there). */
export function TaskBarChart({
  tasks,
  taskLabels,
  domains,
}: {
  tasks: TaskStat[];
  taskLabels: Record<string, string>;
  domains: Domain[];
}) {
  type Row = { kind: "head"; domain: Domain } | { kind: "task"; t: TaskStat };
  const out: Row[] = [];
  let lastDomain: string | null = null;
  tasks.forEach(t => {
    const d = taskDomain(t.k, domains);
    if (d && d.key !== lastDomain) {
      out.push({ kind: "head", domain: d });
      lastDomain = d.key;
    }
    out.push({ kind: "task", t });
  });

  const h = out.reduce((a, r) => a + (r.kind === "head" ? HEAD_H : ROW_H), 0) + 18;
  const w = LABEL_X + 36;
  let y = 11;
  const targetX = PLOT_X + 0.7 * PLOT_W;

  return (
    <div className="ep-taskchart">
      <div className="ep-taskchart-title">Coverage &amp; accuracy</div>
      <p className="ep-taskchart-sub">
        % of each task&rsquo;s questions seen, and % answered correctly
      </p>
      <div className="ep-taskchart-legend">
        <span>
          <i style={{ background: COVERAGE }} /> Coverage
        </span>
        <span>
          <i style={{ background: ACCURACY }} /> Accuracy
        </span>
        <span>
          <i className="ep-taskchart-ok" /> Covered (70% + 75%)
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="ep-taskchart-svg"
        role="img"
        aria-label="Coverage and accuracy for every official task statement"
      >
        <line x1={PLOT_X} y1={3} x2={PLOT_X} y2={h - 8} className="ep-taskchart-axisline" />
        <line
          x1={PLOT_X + PLOT_W}
          y1={3}
          x2={PLOT_X + PLOT_W}
          y2={h - 8}
          className="ep-taskchart-grid"
        />
        <line
          x1={PLOT_X + PLOT_W / 2}
          y1={3}
          x2={PLOT_X + PLOT_W / 2}
          y2={h - 8}
          className="ep-taskchart-grid"
        />
        <line x1={targetX} y1={1} x2={targetX} y2={h - 8} className="ep-taskchart-target" />
        <text x={targetX} y={8} textAnchor="middle" className="ep-taskchart-targetlabel">
          70%
        </text>
        <text x={PLOT_X} y={h - 1} textAnchor="start" className="ep-taskchart-axis">
          0%
        </text>
        <text x={PLOT_X + PLOT_W / 2} y={h - 1} textAnchor="middle" className="ep-taskchart-axis">
          50%
        </text>
        <text x={PLOT_X + PLOT_W} y={h - 1} textAnchor="end" className="ep-taskchart-axis">
          100%
        </text>
        {out.map((row, i) => {
          if (row.kind === "head") {
            const top = y;
            y += HEAD_H;
            return (
              <g key={`h${i}`}>
                <circle cx={8} cy={top + 8} r={2.5} fill={row.domain.tint} />
                <text x={16} y={top + 10.5} className="ep-taskchart-domain">
                  {row.domain.label.toUpperCase()}
                </text>
              </g>
            );
          }
          const { t } = row;
          const top = y;
          y += ROW_H;
          const covW = Math.round(t.cov * PLOT_W);
          const accW = Math.round(Math.max(t.acc, 0) * PLOT_W);
          const barY = top + 3;
          return (
            <g key={t.k}>
              <title>{`${t.k} ${taskLabels[t.k] ?? ""} — ${t.seen}/${t.n} seen, ${Math.round(t.acc * 100)}% correct`}</title>
              <text x={4} y={barY + BAR_H} className="ep-taskchart-code">
                {t.k}
              </text>
              <path d={roundedBar(PLOT_X, barY, covW, BAR_H, 3)} fill={COVERAGE} />
              <path
                d={roundedBar(PLOT_X, barY + BAR_H + GAP, accW, BAR_H, 3)}
                fill={t.seen ? ACCURACY : "none"}
              />
              <text x={LABEL_X} y={barY + BAR_H - 1} className="ep-taskchart-val">
                {Math.round(t.cov * 100)}%
              </text>
              {t.done && (
                <circle cx={LABEL_X + 22} cy={barY + BAR_H - 3} r={3} className="ep-taskchart-ok" />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
