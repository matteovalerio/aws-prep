import { type Tally, tally } from "./score";
import type { SessionKind } from "./session";

/** One question of a completed session. A question left blank in a mock exam is an
    answer with score 0, given when the exam ended. */
export interface StudyAnswer {
  sessionId: string;
  kind: SessionKind;
  startedAt: Date;
  endedAt: Date;
  questionId: string;
  domain: string;
  task: string | null;
  /** From 0 (wrong) to 1 (right). Null while it waits to be evaluated. */
  score: number | null;
  answeredAt: Date;
}

export interface SessionSummary extends Tally {
  id: string;
  kind: SessionKind;
  startedAt: Date;
  endedAt: Date;
}

export interface SessionResult extends SessionSummary {
  certificationId: string;
  /** Percentage to aim for, from the certification. */
  passMark: number;
  domains: (Tally & { key: string })[];
  /** Without those a practice session left halfway never reached. */
  questions: {
    position: number;
    prompt: string;
    domain: string;
    task: string | null;
    /** Ids of the topics that cross domains. */
    concepts: string[];
    answered: boolean;
    flagged: boolean;
    score: number | null;
  }[];
}

/** From the latest session to the oldest. */
export function summarizeSessions(answers: StudyAnswer[]): SessionSummary[] {
  return [...Map.groupBy(answers, a => a.sessionId)]
    .map(([id, ofSession]) => {
      const { kind, startedAt, endedAt } = ofSession[0];
      return { id, kind, startedAt, endedAt, ...tally(ofSession) };
    })
    .sort((a, b) => b.endedAt.getTime() - a.endedAt.getTime());
}
