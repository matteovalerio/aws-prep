import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { type QuestionType, questionTypes } from "@/lib/question-types";
import { domainProblems } from "@/lib/validate";

/** Clearer words for two of Zod's own messages. */
export const explain: z.core.$ZodErrorMap = issue => {
  if (issue.code === "invalid_type" && issue.input === undefined) return "is missing";
  if (issue.code === "invalid_key") return 'must be under a language tag such as "en" or "pt-BR"';
  return undefined;
};

const text = z.string().regex(/\S/, "must not be empty");
const positiveInt = z.int32().positive();

/** Ids are fields of a transfer code, which ":", ";" and "." separate. */
const transferableId = z
  .string()
  .regex(/^[^:;.]+$/, 'must not be empty or contain ":", ";" or "."');

const isLanguageTag = (tag: string): boolean => {
  try {
    return Intl.getCanonicalLocales(tag)[0] === tag;
  } catch {
    return false;
  }
};
const locale = z.string().refine(isLanguageTag, 'must be a language tag such as "en" or "pt-BR"');

const translations = <T extends z.ZodType>(fields: T) => z.record(locale, fields).default({});

const domain = z.strictObject({
  key: text,
  label: text,
  fullName: text,
  weight: z.int().min(1).max(100),
  tint: z.string().regex(/^#[0-9a-f]{6}$/i, 'must be a colour such as "#F2CE8A"'),
  translations: translations(z.strictObject({ label: text, fullName: text })),
});

const task = z.strictObject({
  code: text,
  domain: text,
  label: text,
  translations: translations(z.strictObject({ label: text })),
});

const concept = z.strictObject({
  id: text,
  label: text,
  keywords: z.array(text),
  translations: translations(z.strictObject({ label: text })),
});

const flashcard = z.strictObject({
  id: transferableId,
  category: text,
  front: text,
  back: text,
  translations: translations(z.strictObject({ category: text, front: text, back: text })),
});

/** Its shape depends on the question type, see `questionTypes`. */
const typedByQuestion = z.record(z.string(), z.unknown());

const questionTranslation = z
  .strictObject({
    prompt: text.optional(),
    content: typedByQuestion.optional(),
    explanation: text,
    takeaway: text,
  })
  .refine(t => (t.prompt === undefined) === (t.content === undefined), {
    error: "prompt and content must be translated together",
  });

const question = z
  .strictObject({
    id: transferableId,
    domain: text,
    task: text.optional(),
    level: z.int().min(1).max(3),
    trial: z.boolean().default(false),
    status: z.enum(["draft", "published", "retired"]).default("published"),
    type: text,
    prompt: text,
    content: typedByQuestion,
    solution: typedByQuestion,
    explanation: text,
    takeaway: text,
    concepts: z.array(text).default([]),
    translations: translations(questionTranslation),
  })
  .superRefine((q, ctx) => {
    const report: Report = (path, message) => ctx.addIssue({ code: "custom", path, message });
    const type = Object.hasOwn(questionTypes, q.type) ? questionTypes[q.type] : undefined;
    if (!type) {
      report(["type"], `must be one of: ${Object.keys(questionTypes).join(", ")}`);
      return;
    }
    for (const issue of type.schema.safeParse(q, { error: explain }).error?.issues ?? [])
      report(issue.path, issue.message);
    for (const [language, { content }] of Object.entries(q.translations)) {
      if (content) reportTranslatedContent({ ...q, type, language, translated: content }, report);
    }
  });

type Report = (path: PropertyKey[], message: string) => void;

interface TranslatedContent {
  type: QuestionType;
  language: string;
  content: unknown;
  translated: unknown;
  solution: unknown;
}

function reportTranslatedContent(question: TranslatedContent, report: Report): void {
  const { type, language, content, translated, solution } = question;
  const at = ["translations", language];
  if (!isDeepStrictEqual(withoutTexts(translated), withoutTexts(content))) {
    report([...at, "content"], "may differ from the original only in texts");
    return;
  }
  const { error } = type.schema.safeParse({ content: translated, solution }, { error: explain });
  for (const issue of error?.issues ?? []) report([...at, ...issue.path], issue.message);
}

const withoutTexts = (content: unknown): unknown =>
  JSON.parse(JSON.stringify(content, (key, value) => (key === "text" ? undefined : value)));

/** A whole certification as JSON. The format is documented in docs/formato-certificazione.md. */
export const certificationFile = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]+$/, "must have only lowercase letters, digits and hyphens"),
    code: text,
    vendor: text,
    locale,
    name: text,
    passMark: z.int().min(1).max(100),
    exam: z.strictObject({
      questions: positiveInt,
      minutes: positiveInt,
      mockLengths: z.array(positiveInt).min(1, "needs at least one length"),
      scoringNote: text,
      facts: text,
    }),
    translations: translations(z.strictObject({ name: text, scoringNote: text, facts: text })),
    domains: z.array(domain),
    tasks: z.array(task).default([]),
    concepts: z.array(concept).default([]),
    flashcards: z.array(flashcard).default([]),
    questions: z.array(question),
  })
  .superRefine((file, ctx) => {
    const report: Report = (path, message) => ctx.addIssue({ code: "custom", path, message });

    reportDuplicates(file, report);
    const visible = file.questions.filter(q => q.status !== "retired");
    const usedDomains = new Set(visible.map(q => q.domain));
    for (const problem of domainProblems(file.domains, usedDomains)) report(["domains"], problem);

    reportBrokenLinks(file, report);
    reportOriginalLanguage(file, report);
  });

export type CertificationFile = z.output<typeof certificationFile>;
export type CertificationFileInput = z.input<typeof certificationFile>;

function reportDuplicates(file: CertificationFile, report: Report): void {
  const idLists = {
    domains: file.domains.map(d => d.key),
    tasks: file.tasks.map(t => t.code),
    concepts: file.concepts.map(c => c.id),
    flashcards: file.flashcards.map(c => c.id),
    questions: file.questions.map(q => q.id),
  };
  for (const [list, ids] of Object.entries(idLists)) {
    ids.forEach((id, i) => {
      if (ids.indexOf(id) !== i) report([list, i], "appears more than once");
    });
  }
}

function reportBrokenLinks(file: CertificationFile, report: Report): void {
  const domains = new Set(file.domains.map(d => d.key));
  const concepts = new Set(file.concepts.map(c => c.id));
  const domainOfTask = new Map(file.tasks.map(t => [t.code, t.domain]));

  file.tasks.forEach((t, i) => {
    if (!domains.has(t.domain)) report(["tasks", i, "domain"], `unknown domain "${t.domain}"`);
  });
  file.questions.forEach((q, i) => {
    const at = ["questions", i];
    if (!domains.has(q.domain)) report([...at, "domain"], `unknown domain "${q.domain}"`);
    if (q.task !== undefined && !domainOfTask.has(q.task)) {
      report([...at, "task"], `unknown task "${q.task}"`);
    } else if (q.task !== undefined && domainOfTask.get(q.task) !== q.domain) {
      report([...at, "task"], `task "${q.task}" is not in domain "${q.domain}"`);
    }
    q.concepts.forEach((id, n) => {
      if (!concepts.has(id)) report([...at, "concepts", n], `unknown concept "${id}"`);
      else if (q.concepts.indexOf(id) !== n) report([...at, "concepts", n], `repeated "${id}"`);
    });
  });
}

/** The original texts are already in the exam language: a translation into it would hide them. */
function reportOriginalLanguage(file: CertificationFile, report: Report): void {
  const check = (path: PropertyKey[], item: { translations: Record<string, unknown> }) => {
    if (Object.hasOwn(item.translations, file.locale)) {
      report([...path, "translations", file.locale], "is the language of the exam");
    }
  };
  check([], file);
  for (const list of ["domains", "tasks", "concepts", "flashcards", "questions"] as const) {
    file[list].forEach((item, i) => check([list, i], item));
  }
}
