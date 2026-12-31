import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { REPORT_REASONS, REPORT_STATUSES } from "@/lib/study/question-reports";
import { GRADINGS, SESSION_KINDS, SESSION_STATUSES } from "@/lib/study/session";
import { user } from "./account";
import { certification, flashcard, question, questionVersion } from "./content";

const instant = (name: string) => timestamp(name, { withTimezone: true });

/** A set of questions a learner answers: practice or a mock exam. */
export const studySession = pgTable(
  "study_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    certificationId: text("certification_id")
      .notNull()
      .references(() => certification.id),
    kind: text("kind", { enum: SESSION_KINDS }).notNull(),
    status: text("status", { enum: SESSION_STATUSES }).notNull().default("open"),
    startedAt: instant("started_at").notNull(),
    /** Only for mock exams, which are submitted as they are at this time. */
    expiresAt: instant("expires_at"),
    endedAt: instant("ended_at"),
  },
  t => [
    uniqueIndex("study_session_one_open")
      .on(t.userId, t.certificationId)
      .where(sql`${t.status} = 'open'`),
    index("study_session_user_certification").on(t.userId, t.certificationId),
    check("study_session_status", sql`${t.status} in ('open', 'completed', 'abandoned')`),
    check("study_session_ended", sql`(${t.status} = 'open') = (${t.endedAt} is null)`),
    check("study_session_exam_expires", sql`(${t.kind} = 'exam') = (${t.expiresAt} is not null)`),
  ],
);

export const studySessionQuestion = pgTable(
  "study_session_question",
  {
    sessionId: uuid("session_id")
      .notNull()
      .references(() => studySession.id, { onDelete: "cascade" }),
    /** From 1. */
    position: integer("position").notNull(),
    certificationId: text("certification_id").notNull(),
    questionId: text("question_id").notNull(),
    version: integer("version").notNull(),
    /** Ids of the items of the question, in the order this session shows them. */
    itemOrder: text("item_order").array().notNull(),
    /** Refers to the items by their original id. Null until the learner answers. */
    answer: jsonb("answer"),
    answeredAt: instant("answered_at"),
    /** Null without an answer, even in a submitted mock exam, where it counts as wrong. */
    grading: text("grading", { enum: GRADINGS }),
    /** From 0 (wrong) to 1 (right). Null until graded. */
    score: doublePrecision("score"),
    /** When the learner last opened the question or changed the answer. */
    openedAt: instant("opened_at"),
    /** Time between opening and answering, added up over the changes of a mock exam. */
    secondsSpent: integer("seconds_spent"),
    flagged: boolean("flagged").notNull().default(false),
  },
  t => [
    primaryKey({ columns: [t.sessionId, t.position] }),
    foreignKey({
      name: "study_session_question_version_fk",
      columns: [t.certificationId, t.questionId, t.version],
      foreignColumns: [
        questionVersion.certificationId,
        questionVersion.questionId,
        questionVersion.version,
      ],
    }),
    index("study_session_question_question").on(t.certificationId, t.questionId),
    check("study_session_question_position", sql`${t.position} > 0`),
    check(
      "study_session_question_answered",
      sql`(${t.answer} is null) = (${t.answeredAt} is null)`,
    ),
    check("study_session_question_grading", sql`${t.grading} in ('graded', 'pending')`),
    check(
      "study_session_question_answer_grading",
      sql`(${t.answer} is null) = (${t.grading} is null)`,
    ),
    check(
      "study_session_question_graded",
      sql`(${t.score} is not null) = (${t.grading} is not distinct from 'graded')`,
    ),
    check("study_session_question_score", sql`${t.score} between 0 and 1`),
  ],
);

/** When a learner has to see a card again. A card never rated has no row. */
export const flashcardReview = pgTable(
  "flashcard_review",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    certificationId: text("certification_id").notNull(),
    /** A card of the certification, or else the one made from `questionId`. */
    flashcardId: text("flashcard_id"),
    questionId: text("question_id"),
    /** Index of `BOX_DAYS`: the higher, the longer the wait. */
    box: integer("box").notNull(),
    dueAt: instant("due_at").notNull(),
    reps: integer("reps").notNull(),
    /** Times rated "again". */
    lapses: integer("lapses").notNull(),
    reviewedAt: instant("reviewed_at").notNull(),
  },
  t => [
    uniqueIndex("flashcard_review_flashcard").on(t.userId, t.certificationId, t.flashcardId),
    uniqueIndex("flashcard_review_question").on(t.userId, t.certificationId, t.questionId),
    foreignKey({
      name: "flashcard_review_flashcard_fk",
      columns: [t.certificationId, t.flashcardId],
      foreignColumns: [flashcard.certificationId, flashcard.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "flashcard_review_question_fk",
      columns: [t.certificationId, t.questionId],
      foreignColumns: [question.certificationId, question.id],
    }).onDelete("cascade"),
    check(
      "flashcard_review_one_card",
      sql`(${t.flashcardId} is null) <> (${t.questionId} is null)`,
    ),
    check("flashcard_review_counts", sql`${t.box} >= 0 and ${t.reps} >= 0 and ${t.lapses} >= 0`),
  ],
);

/** A problem a learner found in a question. */
export const questionReport = pgTable(
  "question_report",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    certificationId: text("certification_id").notNull(),
    questionId: text("question_id").notNull(),
    /** The one the learner saw. */
    version: integer("version").notNull(),
    reason: text("reason", { enum: REPORT_REASONS }).notNull(),
    /** Refers to the items by their original id, like the answers. Null if not given. */
    proposedAnswer: jsonb("proposed_answer"),
    /** Empty if not given. */
    details: text("details").notNull(),
    /** Whether to tell the learner when the report is closed. */
    notify: boolean("notify").notNull(),
    status: text("status", { enum: REPORT_STATUSES }).notNull().default("open"),
    /** What the admin answers to the learner. */
    reply: text("reply"),
    createdAt: instant("created_at").notNull(),
  },
  t => [
    foreignKey({
      name: "question_report_version_fk",
      columns: [t.certificationId, t.questionId, t.version],
      foreignColumns: [
        questionVersion.certificationId,
        questionVersion.questionId,
        questionVersion.version,
      ],
    }),
    uniqueIndex("question_report_one_not_closed")
      .on(t.userId, t.certificationId, t.questionId, t.version, t.reason)
      .where(sql`${t.status} <> 'closed'`),
    index("question_report_user_created").on(t.userId, t.createdAt),
    index("question_report_question").on(t.certificationId, t.questionId),
    check(
      "question_report_reason",
      sql`${t.reason} in ('ambiguous_question', 'wrong_solution', 'wrong_explanation', 'outdated', 'typo_or_translation')`,
    ),
    check("question_report_status", sql`${t.status} in ('open', 'in_review', 'closed')`),
  ],
);
