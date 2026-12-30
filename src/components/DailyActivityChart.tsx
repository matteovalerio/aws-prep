import { dailyDomainTotals } from "@/lib/progress";
import type { Domain, Progress } from "@/types";

/* Four validated categorical slots (dark surface #141C2C), default adjacent
   order from the skill's reference palette: node scripts/validate_palette.js
   "#3987e5,#d95926,#199e70,#c98500" --mode dark --surface "#141C2C" -> all
   checks pass (worst adjacent CVD deltaE 8.4, normal-vision 19.8). This chart
   deliberately does NOT reuse the app's own single-hue domain tints (the warm
   amber ramp used by the domain dial): that ramp fails the adjacent-pair gate
   hard (normal-vision deltaE 9.2, below the 15 floor) once two of its steps sit
   touching as stacked segments with no per-segment label, which is exactly
   this chart's layout — the dial avoids the problem by labeling every sector
   directly. "Other" (sessions with no per-task breakdown to attribute) folds
   into a neutral gray, per the skill's own rule for a de-emphasis bucket. */
const DOMAIN_COLORS = ["#3987e5", "#d95926", "#199e70", "#c98500"];
const OTHER_COLOR = "var(--line2)";

const PLOT_H = 90;
const TOP_PAD = 14;
const BAR_W = 26;
const BAR_GAP = 14;
const SEG_GAP = 2;
const AXIS_X = 24;

const niceMax = (n: number): number => (n <= 5 ? 5 : Math.ceil(n / 5) * 5);

/** Rounded top corners only, square at the baseline — the top-of-stack segment. */
const roundedTop = (x: number, y: number, w: number, h: number, r: number): string => {
  const rr = Math.min(r, w / 2, h);
  if (rr <= 0) return `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  return (
    `M${x} ${y + rr} Q${x} ${y} ${x + rr} ${y} L${x + w - rr} ${y} Q${x + w} ${y} ${x + w} ${y + rr} ` +
    `L${x + w} ${y + h} L${x} ${y + h} Z`
  );
};

/** Daily session volume, stacked by exam domain — the last few days of
    practice (bounded by how many sessions the log keeps), not a long-term
    trend. Sessions with no per-task breakdown (older ones, or imported from a
    transfer code) show as a neutral "other" segment instead of being guessed. */
export function DailyActivityChart({
  logs,
  domains,
}: {
  logs: Progress["logs"];
  domains: Domain[];
}) {
  const days = dailyDomainTotals(logs, domains);
  if (!days.length) return null;
  const max = niceMax(Math.max(...days.map(d => d.total)));
  const toY = (v: number) => TOP_PAD + PLOT_H - (v / max) * PLOT_H;
  const w = AXIS_X + days.length * (BAR_W + BAR_GAP);
  const h = TOP_PAD + PLOT_H + 24;

  return (
    <div className="ep-taskchart">
      <div className="ep-taskchart-title">Daily activity</div>
      <p className="ep-taskchart-sub">Questions answered per day, split by domain</p>
      <div className="ep-taskchart-legend">
        {domains.map((d, i) => (
          <span key={d.key}>
            <i style={{ background: DOMAIN_COLORS[i] }} /> {d.label}
          </span>
        ))}
        <span>
          <i style={{ background: OTHER_COLOR }} /> Other
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="ep-taskchart-svg"
        role="img"
        aria-label="Questions answered per day, split by exam domain"
      >
        <line x1={AXIS_X} y1={TOP_PAD} x2={w} y2={TOP_PAD} className="ep-taskchart-grid" />
        <line
          x1={AXIS_X}
          y1={TOP_PAD + PLOT_H}
          x2={w}
          y2={TOP_PAD + PLOT_H}
          className="ep-taskchart-axisline"
        />
        <text x={AXIS_X - 4} y={TOP_PAD + 4} textAnchor="end" className="ep-taskchart-axis">
          {max}
        </text>
        <text
          x={AXIS_X - 4}
          y={TOP_PAD + PLOT_H + 3}
          textAnchor="end"
          className="ep-taskchart-axis"
        >
          0
        </text>
        <text x={AXIS_X} y={9} className="ep-taskchart-axis">
          questions
        </text>
        {days.map((day, i) => {
          const x = AXIS_X + 8 + i * (BAR_W + BAR_GAP);
          const segs = [
            ...domains.map((d, di) => ({
              key: d.key,
              v: day.byDomain[d.key] || 0,
              color: DOMAIN_COLORS[di],
            })),
          ];
          if (day.other) segs.push({ key: "other", v: day.other, color: OTHER_COLOR });
          const lastIdx = segs.map(s => s.v > 0).lastIndexOf(true);
          let cum = 0;
          return (
            <g key={i}>
              <title>{`${day.dateLabel} — ${day.total} questions`}</title>
              {segs.map((s, si) => {
                if (s.v <= 0) return null;
                const y0 = toY(cum),
                  y1 = toY(cum + s.v);
                cum += s.v;
                const segH = Math.max(0, y0 - y1 - (si < lastIdx ? SEG_GAP : 0));
                return si === lastIdx ? (
                  <path key={s.key} d={roundedTop(x, y1, BAR_W, segH, 3)} fill={s.color} />
                ) : (
                  <rect
                    key={s.key}
                    x={x}
                    y={y1 + SEG_GAP}
                    width={BAR_W}
                    height={segH}
                    fill={s.color}
                  />
                );
              })}
              <text
                x={x + BAR_W / 2}
                y={toY(day.total) - 4}
                textAnchor="middle"
                className="ep-taskchart-val"
              >
                {day.total}
              </text>
              <text
                x={x + BAR_W / 2}
                y={TOP_PAD + PLOT_H + 14}
                textAnchor="middle"
                className="ep-taskchart-axis"
              >
                {day.dateLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
