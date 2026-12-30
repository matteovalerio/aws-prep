"use client";

import { useState } from "react";
import { DAY_MS } from "@/lib/utils";
import { useBank } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";
import { DailyActivityChart } from "./DailyActivityChart";
import { TaskBarChart } from "./TaskBarChart";

export interface PlanActions {
  task: (task: string, n: number) => void;
  mock: () => void;
  deck: () => void;
  mastery: () => void;
}

/** Turns the exam date into a plan: phase, today's action, pace and projection. */
export function ExamPlan({ actions }: { actions: PlanActions }) {
  const { cert } = useBank();
  const {
    progress: { exam, logs },
    plan,
    now,
    setExamDate,
    clearExamDate,
  } = useProgress();
  const [editing, setEditing] = useState(false);
  const iso = exam?.date ? new Date(exam.date).toISOString().slice(0, 10) : "";

  if (!exam?.date || !plan || editing) {
    return (
      <div className="ep-card ep-plan">
        <div className="ep-eyebrow">Exam date</div>
        <p className="ep-sub">
          Set the date and the console turns into a plan: phase, daily pace, coverage against where
          you should be today, and a projection of where you are heading.
        </p>
        <div className="ep-actions">
          <input
            type="date"
            className="ep-search ep-mono ep-datein"
            defaultValue={iso}
            aria-label="Exam date"
            onChange={e => {
              if (e.target.value) {
                setExamDate(new Date(`${e.target.value}T09:00:00`).getTime());
                setEditing(false);
              }
            }}
          />
          {exam?.date && (
            <button className="ep-ghost ep-mono" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
        </div>
      </div>
    );
  }

  const {
    daysLeft,
    phase,
    phases,
    tasks,
    tasksDone,
    tasksTarget,
    unseen,
    perDay,
    projected,
    current,
    trendUp,
    daysSinceMock,
    dueCards,
    weeks,
    extraDays,
  } = plan;
  const shown = projected !== null ? projected : current;
  const start = exam.setOn || now;
  const total = Math.max(1, exam.date - start);
  const segs = phases.map((p, i) => {
    const endMs = exam.date - p.from * DAY_MS;
    const startMs = i === 0 ? start : exam.date - phases[i - 1].from * DAY_MS;
    return { ...p, w: Math.max(0, Math.min(1, (endMs - startMs) / total)) };
  });
  const marker = Math.min(1, Math.max(0, (now - start) / total));
  const behind = tasksDone < tasksTarget;
  /* the least covered task, so "today" always points somewhere concrete */
  const focusTask = [...tasks]
    .filter(t => !t.done)
    .sort((a, b) => a.cov - b.cov || a.acc - b.acc)[0];
  const daily = Math.max(5, perDay);
  /* how many more questions of this one task would push it past the 70% coverage
     bar (accuracy also has to hold at 75%, which no fixed count can guarantee) */
  const toCover = focusTask ? Math.max(0, Math.ceil(focusTask.n * 0.7) - focusTask.seen) : 0;
  const fullMock = cert.exam.questions;
  const total_q = cert.questions.length;

  return (
    <div className="ep-card ep-plan">
      <div className="ep-planhead">
        <div>
          <div className="ep-eyebrow">
            {new Date(exam.date).toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}{" "}
            · {phase.label}
          </div>
          <div className="ep-countdown">
            <b className="ep-mono">{daysLeft}</b>
            <span>
              day{daysLeft === 1 ? "" : "s"} left{weeks ? ` · ${weeks}w ${extraDays}d` : ""}
            </span>
          </div>
        </div>
        <div className="ep-planactions">
          <button className="ep-ghost ep-mono" onClick={() => setEditing(true)}>
            Change
          </button>
          <button className="ep-ghost ep-mono" onClick={clearExamDate}>
            Clear
          </button>
        </div>
      </div>

      <div className="ep-timeline">
        {segs.map(sg => (
          <div
            key={sg.id}
            className={`ep-seg ep-seg-${sg.id} ${sg.id === phase.id ? "ep-seg-now" : ""}`}
            style={{ flex: sg.w || 0.001 }}
            title={sg.label}
          >
            <span className="ep-mono">{sg.label}</span>
          </div>
        ))}
        <div className="ep-marker" style={{ left: `${marker * 100}%` }} />
      </div>
      <p className="ep-sub ep-phasenote">{phase.note}</p>

      <div className="ep-today">
        <div className="ep-eyebrow">Do this today</div>
        {phase.id === "coverage" &&
          (focusTask ? (
            <>
              <button
                className="ep-btn ep-todaybtn"
                onClick={() => actions.task(focusTask.k, daily)}
              >
                Practise {daily} questions · task {focusTask.k}
              </button>
              <p className="ep-todaywhy">
                {cert.taskLabels[focusTask.k]} — your least covered task ({focusTask.seen} of{" "}
                {focusTask.n} questions seen, {Math.round(focusTask.cov * 100)}%). At {perDay} a day
                you finish the whole bank ten days before the exam.{" "}
                {toCover > 0 &&
                  `~${toCover} more on this task alone would cross the 70% coverage bar (accuracy still needs to hold at 75%).`}
              </p>
              {toCover > 0 && (
                <button
                  className="ep-ghost ep-mono"
                  style={{ marginTop: 10 }}
                  onClick={() => actions.task(focusTask.k, Math.max(5, toCover))}
                >
                  Instead, stay on task {focusTask.k} until it is covered (≈{Math.max(5, toCover)}{" "}
                  questions)
                </button>
              )}
            </>
          ) : (
            <>
              <button className="ep-btn ep-todaybtn" onClick={actions.mastery}>
                Clear the mastery queue
              </button>
              <p className="ep-todaywhy">
                Every task statement is covered. Keep going with the mastery queue.
              </p>
            </>
          ))}
        {phase.id === "mocks" &&
          (daysSinceMock === null || daysSinceMock >= 2 ? (
            <>
              <button className="ep-btn ep-todaybtn" onClick={actions.mock}>
                Start a {fullMock}-question mock exam
              </button>
              <p className="ep-todaywhy">
                {daysSinceMock === null
                  ? `No mock yet. From here on, the point is stamina over ${cert.exam.minutes} minutes, not just knowledge.`
                  : `Last mock was ${daysSinceMock} days ago. One every two or three days keeps the pacing honest.`}
              </p>
            </>
          ) : (
            <>
              <button
                className="ep-btn ep-todaybtn"
                onClick={focusTask ? () => actions.task(focusTask.k, 10) : actions.mastery}
              >
                {focusTask ? "Practise your weakest task" : "Clear the mastery queue"}
              </button>
              <p className="ep-todaywhy">
                You sat a mock recently. Today review what it exposed instead of sitting another.
              </p>
            </>
          ))}
        {phase.id === "consolidation" && (
          <>
            <button className="ep-btn ep-todaybtn" onClick={actions.mastery}>
              Clear the mastery queue
            </button>
            <p className="ep-todaywhy">
              Final stretch: no new topics. Close what you have already missed and read the cram
              sheet before the exam.
            </p>
          </>
        )}
        <div className="ep-todayalso">
          <button className="ep-ghost ep-mono" onClick={actions.deck} disabled={!dueCards}>
            {dueCards
              ? `Review ${dueCards} flashcard${dueCards === 1 ? "" : "s"} due`
              : "No flashcards due"}
          </button>
          <span className="ep-hint">
            {unseen
              ? `${total_q - unseen} of ${total_q} questions answered at least once`
              : "whole bank seen at least once"}
          </span>
        </div>
      </div>

      <div className="ep-plangrid">
        <div className="ep-planbox">
          <span className="ep-eyebrow">Tasks covered</span>
          <b className="ep-mono" style={{ color: behind ? "var(--no)" : "var(--ok)" }}>
            {tasksDone} of {tasks.length}
          </b>
          <span className="ep-hint">
            a task counts as covered once you have seen 70% of its questions with 75% correct
          </span>
          {tasksTarget > 0 && (
            <span className="ep-hint" style={{ color: behind ? "var(--no)" : "var(--dim)" }}>
              {behind ? "behind pace" : "on pace"} · {tasksTarget} expected by today
            </span>
          )}
        </div>
        <div className="ep-planbox">
          <span className="ep-eyebrow">
            {projected !== null ? "Projected at exam" : "Current form"}
          </span>
          <b
            className="ep-mono"
            style={{
              color:
                shown === null
                  ? "var(--dim)"
                  : shown >= 80
                    ? "var(--ok)"
                    : shown >= 70
                      ? "var(--gold)"
                      : "var(--no)",
            }}
          >
            {shown === null ? "—" : `${shown}%`}
          </b>
          <span className="ep-hint">
            {shown === null
              ? "after your first session"
              : projected !== null
                ? trendUp
                  ? "last sessions plus a rising trend"
                  : "last sessions, trend flat"
                : "mean of your last sessions · projection starts inside three weeks"}
          </span>
        </div>
      </div>

      {projected !== null && projected < 70 && (
        <p className="ep-planwarn">
          Three weeks out with a projection below 70%, moving the date is usually the better call
          than hoping for a late jump. The projection is a straight line through your session
          scores, not a promise, so read it as a signal to change something rather than a verdict.
        </p>
      )}

      <div className="ep-eyebrow ep-trackhead">
        The {tasks.length} official task statements · tap one to practise it
      </div>
      <div className="ep-tasktrack">
        {tasks.map(t => (
          <button
            key={t.k}
            className={`ep-taskpip ${t.done ? "ep-taskpip-done" : t.seen ? "ep-taskpip-part" : ""}`}
            onClick={() => actions.task(t.k, 10)}
            title={`${t.k} · ${cert.taskLabels[t.k]} — ${t.seen} of ${t.n} questions seen, ${Math.round(t.acc * 100)}% correct`}
          >
            <span className="ep-mono">{t.k}</span>
            <span className="ep-pipname">{cert.taskLabels[t.k]}</span>
            <span className="ep-mono ep-pipnum">
              {t.seen}/{t.n} · {Math.round(t.cov * 100)}%
            </span>
          </button>
        ))}
      </div>
      <div className="ep-legend ep-mono">
        <span>
          <i className="ep-dot" /> not started
        </span>
        <span>
          <i className="ep-dot ep-dot-part" /> in progress
        </span>
        <span>
          <i className="ep-dot ep-dot-done" /> covered
        </span>
      </div>

      <details className="ep-taskchart-details">
        <summary className="ep-eyebrow ep-trackhead">
          Coverage, accuracy &amp; daily activity
        </summary>
        <div className="ep-taskchart-row">
          <TaskBarChart tasks={tasks} taskLabels={cert.taskLabels} domains={cert.domains} />
          <DailyActivityChart logs={logs} domains={cert.domains} />
        </div>
      </details>
    </div>
  );
}
