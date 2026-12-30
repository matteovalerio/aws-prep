import { todaySummary } from "@/lib/progress";
import type { Progress } from "@/types";

/** What today's sessions actually covered, broken down by task statement.
    Older sessions (and ones imported from a transfer code) do not carry a
    per-task breakdown, so they count towards the totals but not `perTask`. */
export function TodayPanel({
  logs,
  taskLabels,
  now,
}: {
  logs: Progress["logs"];
  taskLabels: Record<string, string>;
  now: number;
}) {
  const today = todaySummary(logs, now);
  if (!today.sessions) return null;
  const pct = today.questions ? Math.round((today.correct / today.questions) * 100) : null;

  return (
    <div className="ep-card ep-today-panel" style={{ marginTop: 18 }}>
      <div className="ep-eyebrow">Today</div>
      <p className="ep-sub" style={{ margin: "6px 0 0" }}>
        {today.sessions} session{today.sessions === 1 ? "" : "s"} · {today.questions} question
        {today.questions === 1 ? "" : "s"}
        {pct !== null && (
          <>
            {" "}
            · <span className="ep-mono">{pct}%</span> correct
          </>
        )}
      </p>
      {today.perTask.length > 0 && (
        <div className="ep-todaytasks">
          {today.perTask.map(t => (
            <div key={t.k} className="ep-todaytask ep-mono">
              <span>
                {t.k} · {taskLabels[t.k] ?? t.k}
              </span>
              <span>
                +{t.seen} ({Math.round((t.correct / t.seen) * 100)}%)
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
