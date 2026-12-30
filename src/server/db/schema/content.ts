import { type SQL, sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  foreignKey,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* Texts in the main tables are in the language of the exam (`certification.locale`).
   The `*_translation` tables hold the other languages, one row each: a missing row
   means "show the original". */

/** Ids are fields of a transfer code, which ":", ";" and "." separate. "\\x3b" is ";",
    which drizzle-kit would take for the end of the statement. */
const isTransferable = (id: AnyPgColumn): SQL => sql`${id} ~ '^[^:.\\x3b]+$'`;

const notBlank = (column: AnyPgColumn): SQL => sql`${column} ~ '[^[:space:]]'`;

const lastEdit = {
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  /** User id, or null when the edit came from an import. */
  updatedBy: text("updated_by"),
};

export const certification = pgTable(
  "certification",
  {
    /** URL slug and storage namespace. Never change it once published. */
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    vendor: text("vendor").notNull(),
    /** Language of the exam, as a BCP 47 tag such as "en" or "pt-BR". */
    locale: text("locale").notNull(),
    name: text("name").notNull(),
    /** Minimum percentage to pass. */
    passMark: integer("pass_mark").notNull(),
    examQuestions: integer("exam_questions").notNull(),
    examMinutes: integer("exam_minutes").notNull(),
    /** Lengths offered for mock exams. The last one should be the full exam. */
    mockLengths: integer("mock_lengths").array().notNull(),
    scoringNote: text("scoring_note").notNull(),
    facts: text("facts").notNull(),
  },
  t => [
    check("certification_id_slug", sql`${t.id} ~ '^[a-z0-9-]+$'`),
    check("certification_pass_mark_percentage", sql`${t.passMark} between 1 and 100`),
    check("certification_exam_positive", sql`${t.examQuestions} > 0 and ${t.examMinutes} > 0`),
    check("certification_mock_lengths_present", sql`cardinality(${t.mockLengths}) > 0`),
  ],
);

export const certificationTranslation = pgTable(
  "certification_translation",
  {
    certificationId: text("certification_id")
      .notNull()
      .references(() => certification.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    name: text("name").notNull(),
    scoringNote: text("scoring_note").notNull(),
    facts: text("facts").notNull(),
  },
  t => [primaryKey({ columns: [t.certificationId, t.locale] })],
);

export const domain = pgTable(
  "domain",
  {
    certificationId: text("certification_id")
      .notNull()
      .references(() => certification.id),
    key: text("key").notNull(),
    position: integer("position").notNull(),
    label: text("label").notNull(),
    fullName: text("full_name").notNull(),
    /** Share of the exam, in percent. */
    weight: integer("weight").notNull(),
    /** Colour used for this domain in charts. */
    tint: text("tint").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.key] }),
    check("domain_weight_percentage", sql`${t.weight} between 1 and 100`),
  ],
);

export const domainTranslation = pgTable(
  "domain_translation",
  {
    certificationId: text("certification_id").notNull(),
    domainKey: text("domain_key").notNull(),
    locale: text("locale").notNull(),
    label: text("label").notNull(),
    fullName: text("full_name").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.domainKey, t.locale] }),
    foreignKey({
      name: "domain_translation_domain_fk",
      columns: [t.certificationId, t.domainKey],
      foreignColumns: [domain.certificationId, domain.key],
    }).onDelete("cascade"),
  ],
);

/** An official task statement of the exam guide. */
export const task = pgTable(
  "task",
  {
    certificationId: text("certification_id").notNull(),
    code: text("code").notNull(),
    domainKey: text("domain_key").notNull(),
    position: integer("position").notNull(),
    label: text("label").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.code] }),
    foreignKey({
      name: "task_domain_fk",
      columns: [t.certificationId, t.domainKey],
      foreignColumns: [domain.certificationId, domain.key],
    }),
    // Target of question_task_fk, which keeps a question's task inside its domain.
    unique("task_domain_code").on(t.certificationId, t.domainKey, t.code),
  ],
);

export const taskTranslation = pgTable(
  "task_translation",
  {
    certificationId: text("certification_id").notNull(),
    taskCode: text("task_code").notNull(),
    locale: text("locale").notNull(),
    label: text("label").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.taskCode, t.locale] }),
    foreignKey({
      name: "task_translation_task_fk",
      columns: [t.certificationId, t.taskCode],
      foreignColumns: [task.certificationId, task.code],
    }).onDelete("cascade"),
  ],
);

/** What stays the same across the versions of a question. */
export const question = pgTable(
  "question",
  {
    certificationId: text("certification_id").notNull(),
    /** Learners' progress refers to it. Never change it once published. */
    id: text("id").notNull(),
    domainKey: text("domain_key").notNull(),
    taskCode: text("task_code"),
    /** Difficulty, 1 (easy) to 3 (hard). */
    level: integer("level").notNull(),
    /** Shown to visitors without an account, and left out of mock exams. */
    isTrial: boolean("is_trial").notNull().default(false),
    ...lastEdit,
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.id] }),
    foreignKey({
      name: "question_domain_fk",
      columns: [t.certificationId, t.domainKey],
      foreignColumns: [domain.certificationId, domain.key],
    }),
    foreignKey({
      name: "question_task_fk",
      columns: [t.certificationId, t.domainKey, t.taskCode],
      foreignColumns: [task.certificationId, task.domainKey, task.code],
    }),
    check("question_id_transferable", isTransferable(t.id)),
    check("question_level_range", sql`${t.level} between 1 and 3`),
  ],
);

/** The question as a learner saw it. Once published, only `status` may change:
    a correction is a new version. */
export const questionVersion = pgTable(
  "question_version",
  {
    certificationId: text("certification_id").notNull(),
    questionId: text("question_id").notNull(),
    version: integer("version").notNull(),
    status: text("status", { enum: ["draft", "published", "retired"] }).notNull(),
    /** A key of `questionTypes`, which defines the shape of `content` and `solution`. */
    type: text("type").notNull(),
    prompt: text("prompt").notNull(),
    /** What the learner sees besides the prompt, such as the options. */
    content: jsonb("content").notNull(),
    /** Refers to the items of `content` by id. Never send it before the answer. */
    solution: jsonb("solution").notNull(),
    explanation: text("explanation").notNull(),
    /** Rule of thumb to remember. */
    takeaway: text("takeaway").notNull(),
    ...lastEdit,
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.questionId, t.version] }),
    foreignKey({
      name: "question_version_question_fk",
      columns: [t.certificationId, t.questionId],
      foreignColumns: [question.certificationId, question.id],
    }),
    uniqueIndex("question_version_one_published")
      .on(t.certificationId, t.questionId)
      .where(sql`${t.status} = 'published'`),
    uniqueIndex("question_version_one_draft")
      .on(t.certificationId, t.questionId)
      .where(sql`${t.status} = 'draft'`),
    check("question_version_positive", sql`${t.version} > 0`),
    check("question_version_status", sql`${t.status} in ('draft', 'published', 'retired')`),
    check(
      "question_version_complete",
      sql`${t.status} = 'draft' or (${notBlank(t.prompt)} and ${notBlank(t.explanation)} and ${notBlank(t.takeaway)})`,
    ),
  ],
);

export const questionVersionTranslation = pgTable(
  "question_version_translation",
  {
    certificationId: text("certification_id").notNull(),
    questionId: text("question_id").notNull(),
    version: integer("version").notNull(),
    locale: text("locale").notNull(),
    /** Null, like `content`, when only the explanation is translated. */
    prompt: text("prompt"),
    /** Same items and ids as the original, so that `solution` holds in every language. */
    content: jsonb("content"),
    explanation: text("explanation").notNull(),
    takeaway: text("takeaway").notNull(),
    ...lastEdit,
  },
  t => [
    // The generated name would exceed the 63 characters Postgres keeps.
    primaryKey({
      name: "question_version_translation_pk",
      columns: [t.certificationId, t.questionId, t.version, t.locale],
    }),
    foreignKey({
      name: "question_version_translation_version_fk",
      columns: [t.certificationId, t.questionId, t.version],
      foreignColumns: [
        questionVersion.certificationId,
        questionVersion.questionId,
        questionVersion.version,
      ],
    }).onDelete("cascade"),
    check(
      "question_version_translation_prompt_with_content",
      sql`(${t.prompt} is null) = (${t.content} is null)`,
    ),
    check(
      "question_version_translation_complete",
      sql`${notBlank(t.explanation)} and ${notBlank(t.takeaway)}`,
    ),
  ],
);

export const flashcard = pgTable(
  "flashcard",
  {
    certificationId: text("certification_id")
      .notNull()
      .references(() => certification.id),
    /** Review dates refer to it. Never change it once published. */
    id: text("id").notNull(),
    position: integer("position").notNull(),
    category: text("category").notNull(),
    front: text("front").notNull(),
    back: text("back").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.id] }),
    check("flashcard_id_transferable", isTransferable(t.id)),
  ],
);

export const flashcardTranslation = pgTable(
  "flashcard_translation",
  {
    certificationId: text("certification_id").notNull(),
    flashcardId: text("flashcard_id").notNull(),
    locale: text("locale").notNull(),
    category: text("category").notNull(),
    front: text("front").notNull(),
    back: text("back").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.flashcardId, t.locale] }),
    foreignKey({
      name: "flashcard_translation_flashcard_fk",
      columns: [t.certificationId, t.flashcardId],
      foreignColumns: [flashcard.certificationId, flashcard.id],
    }).onDelete("cascade"),
  ],
);

/** A topic that crosses domains, such as "Caching & in-memory". */
export const concept = pgTable(
  "concept",
  {
    certificationId: text("certification_id")
      .notNull()
      .references(() => certification.id),
    id: text("id").notNull(),
    position: integer("position").notNull(),
    label: text("label").notNull(),
    /** Words that suggest this concept for a new question. */
    keywords: text("keywords").array().notNull(),
  },
  t => [primaryKey({ columns: [t.certificationId, t.id] })],
);

export const conceptTranslation = pgTable(
  "concept_translation",
  {
    certificationId: text("certification_id").notNull(),
    conceptId: text("concept_id").notNull(),
    locale: text("locale").notNull(),
    label: text("label").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.conceptId, t.locale] }),
    foreignKey({
      name: "concept_translation_concept_fk",
      columns: [t.certificationId, t.conceptId],
      foreignColumns: [concept.certificationId, concept.id],
    }).onDelete("cascade"),
  ],
);

/** Explicit, so that rewording a question never moves its history to another concept. */
export const questionConcept = pgTable(
  "question_concept",
  {
    certificationId: text("certification_id").notNull(),
    questionId: text("question_id").notNull(),
    conceptId: text("concept_id").notNull(),
  },
  t => [
    primaryKey({ columns: [t.certificationId, t.questionId, t.conceptId] }),
    foreignKey({
      name: "question_concept_question_fk",
      columns: [t.certificationId, t.questionId],
      foreignColumns: [question.certificationId, question.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "question_concept_concept_fk",
      columns: [t.certificationId, t.conceptId],
      foreignColumns: [concept.certificationId, concept.id],
    }).onDelete("cascade"),
  ],
);
