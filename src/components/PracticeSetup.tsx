"use client";

import { useMemo, useState } from "react";
import { availableTasks, buildPracticeSet } from "@/lib/session";
import { useBank } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";
import { useSession } from "@/state/session-context";
import { RunBar } from "./RunBar";

const toggleIn = <T,>(list: T[], item: T): T[] =>
  list.includes(item) ? list.filter(x => x !== item) : [...list, item];

export function PracticeSetup({ onHome }: { onHome: () => void }) {
  const bank = useBank();
  const { cert, domainKeys } = bank;
  const { hist } = useProgress().progress;
  const { start } = useSession();
  const [doms, setDoms] = useState(domainKeys);
  const [picked, setPicked] = useState<string[]>([]);
  const [len, setLen] = useState(20);

  const avail = useMemo(() => availableTasks(bank, doms), [bank, doms]);
  /* a task chip disappears with its domain, and so does its selection */
  const tasks = picked.filter(t => avail.includes(t));
  const all = cert.questions.length;
  const lengths = [...new Set([10, 20, 40].filter(n => n < all).concat(all))];

  return (
    <div className="ep-runner">
      <RunBar onBack={onHome} backLabel="← Console">
        practice
      </RunBar>
      <div className="ep-card ep-qcard">
        <div className="ep-eyebrow">Domains to practice</div>
        <div className="ep-chips">
          {cert.domains.map(d => (
            <button
              key={d.key}
              className={`ep-chip ${doms.includes(d.key) ? "ep-chip-on" : ""}`}
              onClick={() => setDoms(v => toggleIn(v, d.key))}
            >
              {d.label} · {d.weight}%
            </button>
          ))}
        </div>
        {avail.length > 0 && (
          <>
            <div className="ep-eyebrow">Task statements · leave empty to cover them all</div>
            <div className="ep-chips">
              {avail.map(t => (
                <button
                  key={t}
                  className={`ep-chip ${tasks.includes(t) ? "ep-chip-on" : ""}`}
                  onClick={() => setPicked(toggleIn(tasks, t))}
                  title={cert.taskLabels[t]}
                >
                  {t} · {cert.taskLabels[t]}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="ep-eyebrow">Number of questions</div>
        <div className="ep-chips">
          {lengths.map(n => (
            <button
              key={n}
              className={`ep-chip ${len === n ? "ep-chip-on" : ""}`}
              onClick={() => setLen(n)}
            >
              {n === all ? "all" : n}
            </button>
          ))}
        </div>
        <p className="ep-sub">
          Every answer is checked immediately, with an explanation of why the other options fail.
          Questions you have missed and questions you have never seen come up first.
        </p>
        <div className="ep-actions">
          <button
            className="ep-btn"
            disabled={!doms.length}
            onClick={() =>
              start(buildPracticeSet(bank, { domains: doms, tasks, length: len }, hist), "practice")
            }
          >
            Start practice
          </button>
        </div>
      </div>
    </div>
  );
}
