"use client";

import { useState } from "react";
import { secondsPerQuestion } from "@/lib/bank";
import { buildExam } from "@/lib/session";
import { useBank } from "@/state/cert-context";
import { useProgress } from "@/state/progress-context";
import { useSession } from "@/state/session-context";
import { RunBar } from "./RunBar";

export function ExamSetup({ onHome }: { onHome: () => void }) {
  const bank = useBank();
  const { cert } = bank;
  const { hist } = useProgress().progress;
  const { start } = useSession();
  const [len, setLen] = useState(cert.exam.questions);
  const perQuestion = secondsPerQuestion(cert);

  return (
    <div className="ep-runner">
      <RunBar onBack={onHome} backLabel="← Console">
        mock exam
      </RunBar>
      <div className="ep-card ep-qcard">
        <div className="ep-eyebrow">Format</div>
        <div className="ep-chips">
          {cert.exam.mockLengths.map(n => (
            <button
              key={n}
              className={`ep-chip ${len === n ? "ep-chip-on" : ""}`}
              onClick={() => setLen(n)}
            >
              {n} questions · {Math.round((n * perQuestion) / 60)} min
            </button>
          ))}
        </div>
        <p className="ep-sub">
          No feedback until you submit, exactly like the real exam. Flag uncertain questions with F,
          move back and forth freely, and review everything from the question map. You get{" "}
          {perQuestion} seconds per question, the same ratio as the real test.
        </p>
        <div className="ep-actions">
          <button
            className="ep-btn"
            onClick={() => start(buildExam(bank, len, hist), "exam", len * perQuestion)}
          >
            Start mock exam
          </button>
        </div>
      </div>
    </div>
  );
}
