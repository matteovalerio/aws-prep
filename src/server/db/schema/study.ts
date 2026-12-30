import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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
import { SESSION_KINDS, SESSION_STATUSES } from "@/lib/study/session";
import { user } from "./account";
import { certification, questionVersion } from "./content";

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
    check("study_session_question_position", sql`${t.position} > 0`),
    check(
      "study_session_question_answered",
      sql`(${t.answer} is null) = (${t.answeredAt} is null)`,
    ),
  ],
);
