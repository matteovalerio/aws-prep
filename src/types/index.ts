/* Shared domain model. A certification is a self-contained package of
   exam metadata plus a question bank; everything else in the app is
   generic and reads from it. */

/** One exam domain ("sector"). Weights of all domains must sum to 100. */
export interface Domain {
  /** Short stable key, referenced by `Question.d`. */
  key: string;
  /** Short label used in chips and on the dial. */
  label: string;
  /** Full official name. */
  full: string;
  /** Share of the real exam, in percent. */
  weight: number;
  /** Colour used for this domain in charts. */
  tint: string;
}

/** A scenario question. Keys are short because the bank is large. */
export interface Question {
  id: string;
  /** Domain key. */
  d: string;
  /** Difficulty, 1 (easy) to 3 (hard). */
  lvl: 1 | 2 | 3;
  /** Multiple response: the learner must pick `a.length` options. */
  multi?: boolean;
  /** Question text. */
  q: string;
  /** Options. They are shuffled at run time. */
  o: string[];
  /** Indexes of the correct options in `o`. */
  a: number[];
  /** Explanation, including why the distractors fail. */
  e: string;
  /** Rule of thumb. */
  k: string;
}

/** A curated flashcard: category, front, back. */
export interface Flashcard {
  c: string;
  f: string;
  b: string;
}

/** A cross-domain concept: label plus the keywords that map questions to it. */
export interface Concept {
  l: string;
  w: string[];
}

export interface ExamFormat {
  /** Number of questions in the real exam. */
  questions: number;
  /** Duration of the real exam, in minutes. */
  minutes: number;
  /** Lengths offered for mock exams. The last one should be the full exam. */
  mockLengths: number[];
  /** One sentence on how the real exam is scored, shown on the result screen. */
  scoringNote: string;
  /** Short facts line shown in the console footer. */
  facts: string;
}

/** Light metadata, safe to load eagerly for every certification. */
export interface CertificationMeta {
  /** URL slug and storage namespace. Never change it once published. */
  id: string;
  /** Exam code, e.g. "SAA-C03". */
  code: string;
  /** Full certification name. */
  name: string;
  vendor: string;
  /** Language of the exam, as a BCP 47 tag such as "en" or "pt-BR". */
  locale: string;
}

export interface Certification extends CertificationMeta {
  domains: Domain[];
  /** Practice benchmark, percent of correct answers. */
  passMark: number;
  exam: ExamFormat;
  /** Task statement code -> label. */
  taskLabels: Record<string, string>;
  /** Question id -> task statement code. */
  tasks: Record<string, string>;
  questions: Question[];
  cards: Flashcard[];
  concepts: Concept[];
  /** Optional frozen question -> concept mapping, "id:1,2;id:3". */
  conceptSnapshot?: string;
}

/* ── learner progress ───────────────────────────────────────── */

export interface QuestionHistory {
  seen: number;
  correct: number;
  lapses: number;
  streak: number;
  /** In the mastery queue: missed at least once and not yet right twice in a row. */
  wrong: boolean;
}

export interface SrsState {
  box: number;
  due: number;
  reps: number;
  lapses: number;
}

export type SessionMode = "practice" | "exam";

export interface SessionLog {
  t: number;
  mode: SessionMode;
  n: number;
  pct: number;
  /** Task statement code -> how many of this session's questions belonged to it.
      Absent on older sessions and on sessions imported from a transfer code. */
  tasks?: Record<string, { seen: number; correct: number }>;
}

export interface ExamDate {
  date: number;
  setOn: number;
}

export interface Progress {
  hist: Record<string, QuestionHistory>;
  srs: Record<string, SrsState>;
  logs: SessionLog[];
  /** `date: 0` means "cleared": it is kept so that clearing wins over an older date when merging. */
  exam: ExamDate | null;
  /** Reset generation. A higher generation replaces a lower one when merging, so a reset or a
      "replace" import propagates to every synced device instead of being merged away. */
  gen?: number;
}

/* ── sessions ───────────────────────────────────────────────── */

export interface Run {
  set: Question[];
  mode: SessionMode;
  secs: number;
}

export interface SessionOutcome {
  set: Question[];
  picked: Record<string, number[]>;
  flags: Record<string, boolean>;
}

export interface SessionResult extends SessionOutcome {
  mode: SessionMode;
}

export interface DeckCard {
  key: string;
  cat: string;
  front: string;
  back: string;
  /** Generated from a missed question. */
  gen?: boolean;
}

export type Rating = "again" | "hard" | "good" | "easy";
