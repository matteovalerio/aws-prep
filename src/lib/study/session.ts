import { z } from "zod";
import { certificationId } from "@/lib/certification-id";

/** Questions of a session. */
export const MAX_LENGTH = 1000;

const key = z.string().min(1).max(100);
const length = z.int().min(1).max(MAX_LENGTH);

/** What the learner asks for. The server chooses the questions. */
export const sessionRequest = z.discriminatedUnion("kind", [
  /** Free practice. No domains or no tasks means all of them. */
  z.strictObject({
    kind: z.literal("practice"),
    certificationId,
    domains: z.array(key).max(100).default([]),
    tasks: z.array(key).max(500).default([]),
    length,
  }),
  /** As many questions of a task as it takes to call it covered. */
  z.strictObject({ kind: z.literal("coverage"), certificationId, task: key }),
  /** A topic that crosses domains. */
  z.strictObject({ kind: z.literal("concept"), certificationId, concept: key, length }),
  /** Questions missed before and not yet mastered. No length means all of them. With a
      session, those missed in it, even if mastered since. */
  z.strictObject({
    kind: z.literal("mistakes"),
    certificationId,
    session: z.uuid().optional(),
    length: length.optional(),
  }),
  /** The first questions of a new learner, to see where to start from. */
  z.strictObject({ kind: z.literal("intro"), certificationId }),
  /** Mock exam. The length must be one the certification offers. */
  z.strictObject({ kind: z.literal("exam"), certificationId, length }),
]);

export type SessionRequest = z.infer<typeof sessionRequest>;

export const SESSION_KINDS = [
  "practice",
  "coverage",
  "concept",
  "mistakes",
  "intro",
  "exam",
] as const satisfies SessionRequest["kind"][];

export type SessionKind = (typeof SESSION_KINDS)[number];

/** An abandoned session leaves no trace in the learner's history. */
export const SESSION_STATUSES = ["open", "completed", "abandoned"] as const;

export type SessionStatus = (typeof SESSION_STATUSES)[number];

/** Only what changes. A null answer clears it. Its shape depends on the question type,
    which checks it before it is saved. */
export const questionUpdate = z.strictObject({
  answer: z.unknown().optional(),
  flagged: z.boolean().optional(),
});

export type QuestionUpdate = z.infer<typeof questionUpdate>;

/** Quitting drops a mock exam. In practice it is the same as submitting. */
export const sessionEnd = z.strictObject({ action: z.enum(["submit", "quit"]) });

export type EndAction = z.infer<typeof sessionEnd>["action"];

export interface SessionState {
  id: string;
  certificationId: string;
  kind: SessionKind;
  status: SessionStatus;
  /** Null without a time limit. */
  secondsLeft: number | null;
  /** In the order they are shown: the first is at position 1. */
  questions: {
    answered: boolean;
    flagged: boolean;
    /** Null until the learner may know it, and while the answer waits to be evaluated. */
    right: boolean | null;
  }[];
}

/** A question as the learner sees it: nothing outside `outcome` may hint at the solution. */
export interface SessionQuestion {
  position: number;
  type: string;
  domain: string;
  task: string | null;
  /** Difficulty, 1 (easy) to 3 (hard). */
  level: number;
  prompt: string;
  content: unknown;
  answer: unknown;
  flagged: boolean;
  /** Null until the learner may know it: after the answer in practice, after the
      submission in a mock exam. */
  outcome: Outcome | null;
}

/** Whether an answer has its score, or waits for someone to evaluate it. */
export const GRADINGS = ["graded", "pending"] as const;

export type Grading = (typeof GRADINGS)[number];

export interface Outcome {
  grading: Grading;
  /** From 0 (wrong) to 1 (right). Null while pending. */
  score: number | null;
  /** Its shape depends on the question type. */
  solution: unknown;
  explanation: string;
  /** Rule of thumb to remember. */
  takeaway: string;
}
