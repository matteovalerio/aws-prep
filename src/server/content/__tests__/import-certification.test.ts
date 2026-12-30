import { and, asc, eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import saaC03 from "@/certifications/saa-c03";
import { buildBank } from "@/lib/bank";
import { type CertificationFileInput, parseCertificationFile } from "@/lib/certification-file";
import { demoFile } from "@/lib/certification-file/__tests__/demo-file";
import { toCertificationFile } from "@/lib/certification-file/from-package";
import {
  certification,
  concept,
  domain,
  flashcardTranslation,
  question,
  questionConcept,
  questionVersion,
  questionVersionTranslation,
  task,
} from "@/server/db/schema";
import { createTestDatabase } from "@/server/db/test-database";
import type { Database } from "@/server/db/types";
import type { Question } from "@/types";
import { ImportRejectedError, importCertification, previewImport } from "../import-certification";
import { readCertification, readConceptsByQuestion } from "./read-certification";

const [q1, q2] = demoFile.questions;
const longAgo = new Date("2020-01-01");

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
});

beforeEach(async () => {
  await db.execute(sql`truncate ${certification} cascade`);
});

function parsed(input: CertificationFileInput) {
  const { file, problems } = parseCertificationFile(input);
  if (!file) throw new Error(problems.join("\n"));
  return file;
}

const importFile = (input: CertificationFileInput) => importCertification(db, parsed(input));

const withQ1 = (change: Partial<CertificationFileInput["questions"][number]>) => ({
  ...demoFile,
  questions: [{ ...q1, ...change }, q2],
});

const versionsOf = (questionId: string) =>
  db
    .select({
      version: questionVersion.version,
      status: questionVersion.status,
      prompt: questionVersion.prompt,
    })
    .from(questionVersion)
    .where(eq(questionVersion.questionId, questionId))
    .orderBy(asc(questionVersion.version));

async function problemsOf(write: Promise<unknown>): Promise<string[]> {
  const error = await write.catch((e: unknown) => e);
  if (!(error instanceof ImportRejectedError)) throw new Error("The import was not rejected");
  return error.problems;
}

describe("SAA-C03", () => {
  const sortedById = (questions: Question[]) =>
    questions.toSorted((a, b) => a.id.localeCompare(b.id));

  it("arrives in the database as it is in the package", async () => {
    const report = await importFile(toCertificationFile(saaC03));
    expect(report.questions.created).toHaveLength(253);

    const saved = await readCertification(db, saaC03.id);
    const { conceptSnapshot: _, questions, ...rest } = saaC03;
    expect(saved).toEqual({ ...rest, questions: expect.any(Array) });
    expect(sortedById(saved.questions)).toEqual(sortedById(questions));
    expect(await readConceptsByQuestion(db, saaC03.id)).toEqual(
      buildBank(saaC03).conceptIndex.byId,
    );
  });

  it("does not change when imported again", async () => {
    await importFile(toCertificationFile(saaC03));
    await db.update(question).set({ updatedAt: longAgo });
    await db.update(questionVersion).set({ updatedAt: longAgo });

    const { questions } = await importFile(toCertificationFile(saaC03));

    expect(questions).toMatchObject({ created: [], changed: [] });
    expect(questions.unchanged).toHaveLength(253);
    expect(await db.$count(question)).toBe(253);
    expect(await db.$count(questionVersion, eq(questionVersion.updatedAt, longAgo))).toBe(253);
    expect(await db.$count(question, eq(question.updatedAt, longAgo))).toBe(253);
  });
});

describe("a question already published", () => {
  beforeEach(async () => {
    await importFile(demoFile);
  });

  it("gets a new version when its text changes", async () => {
    const { questions } = await importFile(withQ1({ prompt: "New text" }));

    expect(questions).toEqual({ created: [], changed: ["q1"], unchanged: ["q2"] });
    expect(await versionsOf("q1")).toEqual([
      { version: 1, status: "retired", prompt: q1.prompt },
      { version: 2, status: "published", prompt: "New text" },
    ]);
  });

  it("keeps its version when only level and concepts change", async () => {
    const { questions } = await importFile(withQ1({ level: 3, concepts: ["ports"] }));

    expect(questions.changed).toEqual(["q1"]);
    expect(await versionsOf("q1")).toHaveLength(1);
    expect(await db.select({ id: questionConcept.conceptId }).from(questionConcept)).toEqual([
      { id: "ports" },
    ]);
  });

  it("keeps its version when a translated explanation is corrected", async () => {
    const corrected = { explanation: "Corretta", takeaway: "Corretta" };
    await importFile(withQ1({ translations: { it: corrected } }));

    expect(await versionsOf("q1")).toHaveLength(1);
    expect(await db.select().from(questionVersionTranslation)).toMatchObject([
      { version: 1, locale: "it", ...corrected },
    ]);
  });

  it("gets a new version when its translated options change", async () => {
    const translatedAs = (text: string) => {
      const options = [
        { id: "a", text },
        { id: "b", text: "Trasporto" },
      ];
      const texts = { prompt: "Quale livello?", explanation: "Livello 3.", takeaway: "Livello 3." };
      return withQ1({ translations: { it: { ...texts, content: { options } } } });
    };
    await importFile(translatedAs("Rete"));
    expect(await versionsOf("q1")).toHaveLength(1);

    await importFile(translatedAs("Livello di rete"));
    expect(await versionsOf("q1")).toHaveLength(2);
  });

  it("stays visible while the file holds a draft of it", async () => {
    await importFile(withQ1({ status: "draft", prompt: "First draft" }));
    await importFile(withQ1({ status: "draft", prompt: "Second draft" }));
    expect(await versionsOf("q1")).toEqual([
      { version: 1, status: "published", prompt: q1.prompt },
      { version: 2, status: "draft", prompt: "Second draft" },
    ]);

    await importFile(withQ1({ prompt: "Second draft" }));
    expect(await versionsOf("q1")).toEqual([
      { version: 1, status: "retired", prompt: q1.prompt },
      { version: 2, status: "published", prompt: "Second draft" },
    ]);
  });

  it("can be retired and published again", async () => {
    const spare = { ...q1, id: "q3" };
    const file = (status: "retired" | "published") => ({
      ...demoFile,
      questions: [{ ...q1, status }, q2, spare],
    });
    await importFile(file("retired"));
    expect(await versionsOf("q1")).toMatchObject([{ status: "retired" }]);

    const again = await importFile(file("retired"));
    expect(again.questions.changed).toEqual([]);

    await importFile(file("published"));
    expect(await versionsOf("q1")).toMatchObject([{ status: "retired" }, { status: "published" }]);
  });

  it("is not published over a draft that a person has edited", async () => {
    await importFile(withQ1({ status: "draft", prompt: "First draft" }));
    await db
      .update(questionVersion)
      .set({ prompt: "Edited", updatedBy: "admin-1" })
      .where(eq(questionVersion.status, "draft"));

    expect(await problemsOf(importFile(withQ1({ prompt: "New text" })))).toEqual([
      "questions[q1]: has a draft edited by a person, publish or delete it",
    ]);
    expect(await versionsOf("q1")).toMatchObject([{ prompt: q1.prompt }, { prompt: "Edited" }]);
  });
});

describe("a draft whose translation a person has edited", () => {
  const draft = withQ1({ status: "draft" });
  const byPerson = { explanation: "Rivista", updatedBy: "admin-1" };

  beforeEach(async () => {
    await importFile(draft);
    await db.update(questionVersionTranslation).set(byPerson);
  });

  it.each([
    ["the same file", draft],
    ["a new text", withQ1({ status: "draft", prompt: "New text" })],
    ["a new text without that language", withQ1({ prompt: "New text", translations: {} })],
  ])("is not overwritten by %s", async (_, file) => {
    expect(await problemsOf(importFile(file))).toHaveLength(1);
    expect(await db.select().from(questionVersionTranslation)).toMatchObject([byPerson]);
  });

  it("does not block a file that agrees with it", async () => {
    const agreeing = {
      it: { explanation: byPerson.explanation, takeaway: "Il routing è al livello 3." },
    };
    const { questions } = await importFile(withQ1({ status: "draft", translations: agreeing }));

    expect(questions.changed).toEqual([]);
  });
});

it("reports what changes besides questions", async () => {
  await importFile(demoFile);
  const { written, deleted, questions } = await importFile({
    ...demoFile,
    passMark: 60,
    tasks: [{ code: "N-S", domain: "net", label: "Switching" }],
    flashcards: [{ ...demoFile.flashcards[0], back: "443/tcp" }],
    questions: [{ ...q1, task: "N-S" }, q2],
  });

  expect(written).toEqual({
    certification: ["demo-01"],
    domains: [],
    tasks: ["N-S"],
    concepts: [],
    flashcards: ["c0"],
  });
  expect(deleted).toEqual({ domains: [], tasks: ["N-R"] });
  expect(questions.changed).toEqual(["q1"]);
});

describe("what the file no longer mentions", () => {
  it("is reported and left as it is", async () => {
    const italian = { category: "Porte", front: "HTTPS", back: "443" };
    const [card] = demoFile.flashcards;
    await importFile({
      ...demoFile,
      flashcards: [{ ...card, translations: { it: italian } }],
      questions: [...demoFile.questions, { ...q1, id: "q3" }],
    });
    const { notInFile } = await importFile({
      ...demoFile,
      concepts: demoFile.concepts.slice(0, 1),
      flashcards: [],
    });

    expect(notInFile).toEqual({ questions: ["q3"], flashcards: ["c0"], concepts: ["ports"] });
    expect(await versionsOf("q3")).toMatchObject([{ status: "published" }]);
    expect(await db.select().from(flashcardTranslation)).toMatchObject([italian]);
  });

  it("comes after what the file lists, in the same order as before", async () => {
    const [layers, ports] = demoFile.concepts;
    const dns = { id: "dns", label: "DNS", keywords: ["dns"] };
    const withoutLinks = { ...q1, concepts: [] };
    await importFile({ ...demoFile, concepts: [ports, layers] });
    await importFile({ ...demoFile, concepts: [dns], questions: [withoutLinks, q2] });

    const saved = await db.select().from(concept).orderBy(asc(concept.position));
    expect(saved).toMatchObject([
      { id: "dns", position: 0 },
      { id: "ports", position: 1 },
      { id: "layers", position: 2 },
    ]);
  });

  it("is deleted if it is a domain or a task", async () => {
    await importFile(demoFile);
    await importFile({
      ...demoFile,
      domains: [{ ...demoFile.domains[1], weight: 100 }],
      tasks: [],
      questions: [{ ...q1, domain: "sec", task: undefined }, q2],
    });

    expect(await db.select({ key: domain.key }).from(domain)).toEqual([{ key: "sec" }]);
    expect(await db.$count(task)).toBe(0);
  });

  it.each([
    [
      "domain",
      { domains: [{ ...demoFile.domains[1], weight: 100 }], tasks: [], questions: [q2] },
      'domain "net"',
    ],
    [
      "task",
      { tasks: [], questions: [{ ...q1, id: "q3", task: undefined }, q2] },
      'task "N-R" in domain "net"',
    ],
  ])("cannot be a %s that other questions need", async (_, change, needed) => {
    await importFile(demoFile);

    expect(await problemsOf(importFile({ ...demoFile, name: "New name", ...change }))).toEqual([
      `question "q1" is in the database but not in the file, and needs ${needed}`,
    ]);
    const [saved] = await db.select({ name: certification.name }).from(certification);
    expect(saved.name).toBe(demoFile.name);
  });
});

it("moves a task to another domain together with its questions", async () => {
  await importFile(demoFile);
  await importFile({
    ...demoFile,
    tasks: [{ ...demoFile.tasks[0], domain: "sec" }],
    questions: [
      { ...q1, domain: "sec" },
      { ...q2, domain: "net" },
    ],
  });

  const [moved] = await db
    .select()
    .from(question)
    .where(and(eq(question.id, "q1"), eq(question.taskCode, "N-R")));
  expect(moved.domainKey).toBe("sec");
});

it("previews an import without saving it", async () => {
  await importFile(demoFile);
  const { questions } = await previewImport(db, parsed(withQ1({ prompt: "New text" })));

  expect(questions.changed).toEqual(["q1"]);
  expect(await versionsOf("q1")).toMatchObject([{ version: 1, prompt: q1.prompt }]);
});
