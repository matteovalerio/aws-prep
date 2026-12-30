"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { Run, SessionOutcome } from "@/types";
import { outcomeOnQuit } from "@/lib/session";
import { fmtTime, optionLetter, sameAnswer } from "@/lib/utils";
import { useBank } from "@/state/cert-context";
import { RunBar } from "./RunBar";

/* Buttons that run their own action on Enter. On the options and the main button
   Enter checks or goes on, because focus stays on an option after a click. */
const OWN_ENTER = "button:not([data-enter-primary])";

/* Question screen. Practice checks each answer immediately; a mock exam
   runs on the clock with no feedback until it is submitted. */
export function Runner({
  run,
  onFinish,
  onQuit,
}: {
  run: Run;
  onFinish: (o: SessionOutcome) => void;
  onQuit: () => void;
}) {
  const { cert, domains } = useBank();
  const { set, mode, secs: seconds } = run;
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState(seconds || 0);
  const [nav, setNav] = useState(false);
  const submitted = useRef(false);
  const timed = mode === "exam";
  const q = set[i];
  const sel = picked[q.id] || [];
  const isChecked = !!checked[q.id];
  const right = isChecked && sameAnswer(sel, q.a);
  const task = cert.tasks[q.id];

  useEffect(() => {
    if (!timed) return;
    const t = setInterval(() => setLeft(v => (v <= 1 ? 0 : v - 1)), 1000);
    return () => clearInterval(t);
  }, [timed]);

  const finish = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    onFinish({ set, picked, flags });
  }, [set, picked, flags, onFinish]);

  useEffect(() => {
    if (timed && left === 0 && seconds) finish();
  }, [left, timed, seconds, finish]);

  const toggle = (idx: number) => {
    if (isChecked) return;
    setPicked(p => {
      const cur = p[q.id] || [];
      if (q.multi) {
        const next = cur.includes(idx)
          ? cur.filter(x => x !== idx)
          : [...cur, idx].slice(-q.a.length);
        return { ...p, [q.id]: next };
      }
      return { ...p, [q.id]: [idx] };
    });
  };
  const toggleFlag = () => setFlags(f => ({ ...f, [q.id]: !f[q.id] }));

  const advance = () => {
    if (i + 1 < set.length) {
      setI(i + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else finish();
  };
  const primary = () => {
    if (timed) advance();
    else if (!isChecked) {
      if (sel.length) setChecked(c => ({ ...c, [q.id]: true }));
    } else advance();
  };

  useEffect(() => {
    if (nav) return;
    const h = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const buttonHandlesEnter = target?.matches(OWN_ENTER);
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= q.o.length) {
        toggle(n - 1);
        /* or the next Enter would repeat that button instead of checking */
        if (buttonHandlesEnter) target?.blur();
        return;
      }
      if (e.key === "Enter" && !buttonHandlesEnter) {
        e.preventDefault();
        primary();
      }
      if (e.key === "ArrowRight" && timed) advance();
      if (e.key === "ArrowLeft" && timed && i > 0) setI(i - 1);
      if (e.key.toLowerCase() === "f") toggleFlag();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const answeredCount = Object.keys(picked).filter(k => (picked[k] || []).length).length;
  const last = i + 1 === set.length;

  /* after a mouse click (detail > 0) Enter must check or go on, not repeat the clicked button */
  const releaseClickedButton = (e: MouseEvent<HTMLDivElement>) => {
    const focused = document.activeElement;
    if (e.detail > 0 && focused instanceof HTMLElement && focused.matches(OWN_ENTER))
      focused.blur();
  };

  const quit = () => {
    const outcome = outcomeOnQuit(run, { picked, checked, flags });
    if (submitted.current || !outcome) {
      onQuit();
      return;
    }
    submitted.current = true;
    onFinish(outcome);
  };

  return (
    <div className="ep-runner" onClick={releaseClickedButton}>
      <RunBar
        onBack={quit}
        right={
          timed ? (
            <span className={`ep-mono ep-clock ${left < 300 ? "ep-clock-warn" : ""}`}>
              {fmtTime(left)}
            </span>
          ) : (
            <span className="ep-mono ep-clock">practice</span>
          )
        }
      >
        <span>
          {String(i + 1).padStart(2, "0")} / {set.length}
        </span>
        <span className="ep-sep">·</span>
        <span style={{ color: domains[q.d]?.tint }}>{domains[q.d]?.label ?? q.d}</span>
        {task && (
          <>
            <span className="ep-sep">·</span>
            <span>task {task}</span>
          </>
        )}
        <span className="ep-sep">·</span>
        <span>
          difficulty {"▮".repeat(q.lvl)}
          {"▯".repeat(3 - q.lvl)}
        </span>
      </RunBar>
      <div className="ep-prog">
        <div className="ep-prog-fill" style={{ width: `${((i + 1) / set.length) * 100}%` }} />
      </div>

      <div className="ep-card ep-qcard">
        <p className="ep-question">{q.q}</p>
        {q.multi && <div className="ep-eyebrow">Multiple response · choose {q.a.length}</div>}

        <div className="ep-options">
          {q.o.map((opt, idx) => {
            const on = sel.includes(idx);
            let cls = "ep-opt";
            if (on) cls += " ep-opt-on";
            if (isChecked) {
              if (q.a.includes(idx)) cls += " ep-opt-right";
              else if (on) cls += " ep-opt-wrong";
            }
            return (
              <button
                key={idx}
                className={cls}
                onClick={() => toggle(idx)}
                disabled={isChecked}
                data-enter-primary
              >
                <span className="ep-opt-key ep-mono">{optionLetter(idx)}</span>
                <span className="ep-opt-text">{opt}</span>
              </button>
            );
          })}
        </div>

        {isChecked && (
          <div className={`ep-expl ${right ? "ep-expl-ok" : "ep-expl-no"}`}>
            <div className="ep-eyebrow">
              {right ? "Correct" : `Correct answer: ${q.a.map(optionLetter).join(" and ")}`}
            </div>
            <p>{q.e}</p>
            <div className="ep-key">
              <span className="ep-mono">rule of thumb</span>
              {q.k}
            </div>
          </div>
        )}

        <div className="ep-actions">
          <button
            className={`ep-flag ep-mono ${flags[q.id] ? "ep-flag-on" : ""}`}
            onClick={toggleFlag}
          >
            {flags[q.id] ? "◆ Flagged" : "◇ Flag (F)"}
          </button>
          {timed && i > 0 && (
            <button className="ep-ghost ep-mono" onClick={() => setI(i - 1)}>
              Previous
            </button>
          )}
          {timed && (
            <button className="ep-ghost ep-mono" onClick={() => setNav(true)}>
              Question map
            </button>
          )}
          <button
            className="ep-btn"
            onClick={primary}
            disabled={!timed && !isChecked && !sel.length}
            data-enter-primary
          >
            {timed
              ? last
                ? "Submit exam"
                : "Next"
              : isChecked
                ? last
                  ? "See results"
                  : "Next"
                : "Check"}
          </button>
        </div>
        <div className="ep-hint ep-mono ep-keys">
          {timed
            ? `1-${q.o.length} select · ← → navigate · F flag · Enter next`
            : `1-${q.o.length} select · Enter to check and continue`}
        </div>
      </div>

      {nav && (
        <div className="ep-modal" onClick={() => setNav(false)}>
          <div className="ep-card ep-modal-card" onClick={e => e.stopPropagation()}>
            <div className="ep-eyebrow">
              Question map · {answeredCount} answered of {set.length}
            </div>
            <div className="ep-grid-nav">
              {set.map((sq, idx) => {
                const ans = (picked[sq.id] || []).length > 0;
                return (
                  <button
                    key={sq.id}
                    className={`ep-navcell ep-mono ${ans ? "ep-navcell-ans" : ""} ${flags[sq.id] ? "ep-navcell-flag" : ""} ${idx === i ? "ep-navcell-cur" : ""}`}
                    onClick={() => {
                      setI(idx);
                      setNav(false);
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="ep-modal-foot">
              <span className="ep-hint ep-mono">filled = answered · gold border = flagged</span>
              <button className="ep-btn" onClick={finish}>
                Submit now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
