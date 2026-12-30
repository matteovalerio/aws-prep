"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { certifications } from "@/certifications/registry";
import { secondsPerQuestion } from "@/lib/bank";
import { buildExam, drillSet, taskSet } from "@/lib/session";
import { useBank, useCertPath } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";
import { useSession } from "@/state/session-context";
import { ConceptGaps } from "./ConceptGaps";
import { DomainBar } from "./DomainBar";
import { DomainDial } from "./DomainDial";
import { ExamPlan } from "./ExamPlan";
import { TodayPanel } from "./TodayPanel";

/** Maximum questions in a drill started from the weakest-concepts panel. */
const GAP_DRILL = 15;

/** The certification's home screen: plan, readiness, modes and history. */
export function Console() {
  const bank = useBank();
  const { cert, domains } = bank;
  const router = useRouter();
  const path = useCertPath();
  const {
    progress: { hist, logs },
    loaded,
    now,
    deck,
    stats,
    totals,
    wrongIds,
    due,
    reset,
    sync,
  } = useProgress();
  const { start } = useSession();

  const mastery = () => start(drillSet(bank, wrongIds), "practice");
  const fullMock = () =>
    start(
      buildExam(bank, cert.exam.questions, hist),
      "exam",
      cert.exam.questions * secondsPerQuestion(cert),
    );
  const go = (p: string) => () => router.push(path(p));
  const confirmReset = () => {
    const where = sync.key ? " on every synced device" : "";
    if (
      window.confirm(`Delete all saved progress for ${cert.code}${where}? This cannot be undone.`)
    )
      reset();
  };

  return (
    <>
      <header className="ep-head">
        <div>
          <div className="ep-eyebrow">
            {cert.name} · {cert.code}
          </div>
          <h1 className="ep-title">
            Exam readiness <span>console</span>
          </h1>
          <p className="ep-sub">
            {cert.questions.length} scenario questions weighted like the real exam, timed mock exams
            and guided error review, mapped to every official task statement.{" "}
            {sync.key
              ? "Progress syncs across your devices."
              : "Progress is saved in this browser: turn on sync to use it on other devices."}
          </p>
        </div>
        <div className="ep-headnums">
          <div className="ep-headnum">
            <b className="ep-mono">{totals.touched}</b>
            <span>seen</span>
          </div>
          <div className="ep-headnum">
            <b className="ep-mono">
              {totals.seen ? `${Math.round((totals.correct / totals.seen) * 100)}%` : "—"}
            </b>
            <span>accuracy</span>
          </div>
          <div className="ep-headnum">
            <b className="ep-mono">{wrongIds.length}</b>
            <span>to master</span>
          </div>
          <div className="ep-headnum">
            <b className="ep-mono">{due}</b>
            <span>cards due</span>
          </div>
        </div>
      </header>

      <ExamPlan
        actions={{
          task: (k, n) => start(taskSet(bank, k, n), "practice"),
          mock: fullMock,
          deck: go("/flashcards"),
          mastery,
        }}
      />

      <div className="ep-cols">
        <div className="ep-card">
          <div className="ep-eyebrow">Accuracy by domain · sector width matches exam weighting</div>
          <DomainDial domains={cert.domains} stats={stats} />
          <div className="ep-ready">
            <div>
              <div className="ep-eyebrow" style={{ marginBottom: 2 }}>
                Readiness index
              </div>
              <b className="ep-mono">
                {loaded ? totals.readiness : "··"}
                <span style={{ fontSize: 16, color: "var(--dim)" }}>/100</span>
              </b>
            </div>
            <p>Blends accuracy and coverage, weighted by the official domain weightings.</p>
          </div>
        </div>

        <div>
          <div className="ep-card">
            <div className="ep-eyebrow">
              Exam domains · the line is a personal target, not a requirement: scoring is
              compensatory
            </div>
            {cert.domains.map(d => (
              <DomainBar
                key={d.key}
                domain={d}
                correct={stats[d.key].correct}
                seen={stats[d.key].seen}
                passMark={cert.passMark}
              />
            ))}
            {totals.weak && (
              <p className="ep-sub" style={{ marginTop: 16 }}>
                Current weak spot:{" "}
                <strong style={{ color: domains[totals.weak].tint }}>
                  {domains[totals.weak].full}
                </strong>
                . Targeted practice on this domain is the fastest way to lift the readiness index.
              </p>
            )}
          </div>

          <div className="ep-modes">
            <button className="ep-mode" onClick={go("/practice")}>
              <h3>Practice</h3>
              <p>
                Immediate feedback with a full explanation. Pick domains, task statements and
                length.
              </p>
            </button>
            <button className="ep-mode" onClick={go("/exam")}>
              <h3>Mock exam</h3>
              <p>Domain-weighted set, on the clock, with no feedback until you submit.</p>
            </button>
            <button className="ep-mode" disabled={!wrongIds.length} onClick={mastery}>
              <h3>Mastery queue</h3>
              <p>
                {wrongIds.length
                  ? `${wrongIds.length} questions not yet mastered. A question leaves the queue after two correct answers in a row.`
                  : "Nothing pending: every question you have missed has been answered right twice since."}
              </p>
            </button>
            <button className="ep-mode" onClick={go("/flashcards")}>
              <h3>Spaced repetition</h3>
              <p>
                {due} card{due === 1 ? "" : "s"} due of {deck.length}, including cards built from
                every question you missed.
              </p>
            </button>
            <button className="ep-mode" onClick={go("/cram")}>
              <h3>Cram sheet</h3>
              <p>
                Every rule of thumb in the bank on one searchable page, grouped by task statement.
              </p>
            </button>
          </div>

          <ConceptGaps onDrill={ids => start(drillSet(bank, ids, GAP_DRILL), "practice")} />

          <TodayPanel logs={logs} taskLabels={cert.taskLabels} now={now} />

          {logs.length > 0 && (
            <div className="ep-card ep-logs" style={{ marginTop: 18 }}>
              <div className="ep-eyebrow">Recent sessions</div>
              {logs.map((l, idx) => (
                <div key={idx} className="ep-log ep-mono">
                  <span>
                    {new Date(l.t).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    · {l.mode === "exam" ? "mock exam" : "practice"} · {l.n} questions
                  </span>
                  <strong style={{ color: l.pct >= cert.passMark ? "var(--ok)" : "var(--no)" }}>
                    {l.pct}%
                  </strong>
                </div>
              ))}
            </div>
          )}

          <div className="ep-foot">
            <span className="ep-hint ep-mono">{cert.exam.facts}</span>
            <div className="ep-actions" style={{ marginTop: 0 }}>
              {certifications.length > 1 && (
                <Link className="ep-ghost ep-mono" href="/">
                  Certifications
                </Link>
              )}
              <button
                className="ep-ghost ep-mono"
                onClick={go("/sync")}
                style={
                  sync.status === "offline" ||
                  sync.status === "unavailable" ||
                  sync.status === "rejected"
                    ? { color: "var(--no)" }
                    : undefined
                }
              >
                Sync{" "}
                {sync.status === "off"
                  ? "off"
                  : sync.status === "synced" || sync.status === "syncing" || sync.status === "idle"
                    ? "on"
                    : "problem"}
              </button>
              <button className="ep-ghost ep-mono" onClick={confirmReset}>
                Reset progress
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
