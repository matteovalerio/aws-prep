import { and, eq, sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import saaC03 from "@/certifications/saa-c03";
import { buildBank } from "@/lib/bank";
import { questionTypes } from "@/lib/question-types";
import type { Question } from "@/types";
import {
  certification,
  domain,
  flashcard,
  question,
  questionVersion,
  questionVersionTranslation,
  task,
} from "../schema";
import { createTestDatabase } from "../test-database";
import type { Database } from "../types";
import { readCertification, readConceptsByQuestion, saveCertification } from "./certification-rows";

const certificationId = "demo-01";

const demo = {
  id: certificationId,
  code: "DEMO-01",
  vendor: "Demo",
  locale: "en",
  name: "Demo certification",
  passMark: 70,
  examQuestions: 40,
  examMinutes: 60,
  mockLengths: [10, 40],
  scoringNote: "Scored in percent",
  facts: "40 questions",
};

const network = {
  certificationId,
  key: "net",
  position: 0,
  label: "Network",
  fullName: "Network fundamentals",
  weight: 60,
  tint: "#F2CE8A",
};
const security = { ...network, key: "sec", position: 1, label: "Security", weight: 40 };

// The code says nothing about the domain, unlike "1.1" in SAA-C03.
const routing = { certificationId, code: "N-R", domainKey: "net", position: 0, label: "Routing" };

const q1 = { certificationId, id: "q1", domainKey: "net", taskCode: "N-R", level: 1 };

const draft = {
  certificationId,
  questionId: "q1",
  version: 1,
  status: "draft" as const,
  type: "single-choice",
  prompt: "Which layer routes packets?",
  content: {
    options: [
      { id: "a", text: "Network" },
      { id: "b", text: "Transport" },
    ],
  },
  solution: { correct: ["a"] },
  explanation: "Routers work at layer 3.",
  takeaway: "Routing is layer 3.",
};
const published = { ...draft, status: "published" as const };

const explanationInItalian = {
  certificationId,
  questionId: "q1",
  version: 1,
  locale: "it",
  explanation: "I router lavorano al livello 3.",
  takeaway: "Il routing è al livello 3.",
};

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
});

beforeEach(async () => {
  await db.execute(sql`truncate ${certification} cascade`);
  await db.insert(certification).values(demo);
  await db.insert(domain).values([network, security]);
  await db.insert(task).values(routing);
  await db.insert(question).values(q1);
});

/** Name of the constraint that rejects a write, or undefined if the write succeeds. */
async function violatedBy(write: PromiseLike<unknown>): Promise<string | undefined> {
  try {
    await write;
    return undefined;
  } catch (error) {
    return ((error as Error).cause as { constraint?: string }).constraint;
  }
}

const sortedById = (questions: Question[]): Question[] =>
  questions.toSorted((a, b) => a.id.localeCompare(b.id));

it("holds the whole SAA-C03 certification", async () => {
  await saveCertification(db, saaC03);
  const cert = await readCertification(db, saaC03.id);

  const { conceptSnapshot: _, questions, ...rest } = saaC03;
  expect(cert).toEqual({ ...rest, questions: expect.any(Array) });
  expect(sortedById(cert.questions)).toEqual(sortedById(questions));
  expect(await readConceptsByQuestion(db, saaC03.id)).toEqual(buildBank(saaC03).conceptIndex.byId);
});

it("saves SAA-C03 questions that match their question type", async () => {
  await saveCertification(db, saaC03);
  const versions = await db.select().from(questionVersion);

  const invalid = versions.filter(v => !questionTypes[v.type]?.schema.safeParse(v).success);
  expect(invalid).toEqual([]);
});

it("saves and reads back a question of a new type", async () => {
  const ordering = {
    ...draft,
    type: "ordering",
    prompt: "Sort the layers from the lowest.",
    content: {
      items: [
        { id: "a", text: "Transport" },
        { id: "b", text: "Physical" },
        { id: "c", text: "Network" },
      ],
    },
    solution: { order: ["b", "c", "a"] },
  };
  await db.insert(questionVersion).values(ordering);

  const [saved] = await db.select().from(questionVersion);
  expect(saved).toMatchObject(ordering);
});

describe("translations", () => {
  it("accepts a new language, for the explanation alone or the whole question", async () => {
    const wholeQuestionInPortuguese = {
      ...explanationInItalian,
      locale: "pt-BR",
      prompt: "Qual camada roteia pacotes?",
      content: {
        options: [
          { id: "a", text: "Rede" },
          { id: "b", text: "Transporte" },
        ],
      },
    };
    await db.insert(questionVersion).values(published);
    await db
      .insert(questionVersionTranslation)
      .values([explanationInItalian, wholeQuestionInPortuguese]);

    const saved = await db.select().from(questionVersionTranslation);
    expect(saved).toMatchObject([
      { ...explanationInItalian, prompt: null, content: null },
      wholeQuestionInPortuguese,
    ]);
  });

  it("rejects a translated prompt without its options", async () => {
    await db.insert(questionVersion).values(published);
    const write = db
      .insert(questionVersionTranslation)
      .values({ ...explanationInItalian, prompt: "Quale livello instrada i pacchetti?" });

    expect(await violatedBy(write)).toBe("question_version_translation_prompt_with_content");
  });

  it.each(["explanation", "takeaway"])("rejects a blank %s", async field => {
    await db.insert(questionVersion).values(published);
    const write = db
      .insert(questionVersionTranslation)
      .values({ ...explanationInItalian, [field]: " " });

    expect(await violatedBy(write)).toBe("question_version_translation_complete");
  });
});

describe("question versions", () => {
  it("can publish a correction more than once", async () => {
    await db.insert(questionVersion).values(published);

    for (const version of [2, 3]) {
      await db
        .update(questionVersion)
        .set({ status: "retired" })
        .where(eq(questionVersion.status, "published"));
      await db.insert(questionVersion).values({ ...published, version });
    }

    const saved = await db
      .select({ version: questionVersion.version, status: questionVersion.status })
      .from(questionVersion)
      .orderBy(questionVersion.version);
    expect(saved).toEqual([
      { version: 1, status: "retired" },
      { version: 2, status: "retired" },
      { version: 3, status: "published" },
    ]);
  });

  it.each([
    ["version 0", { version: 0 }, "question_version_positive"],
    ["unknown status", { status: "live" as "draft" }, "question_version_status"],
    [
      "blank text once retired",
      { status: "retired" as const, prompt: "" },
      "question_version_complete",
    ],
  ])("rejects %s", async (_, change, constraint) => {
    const write = db.insert(questionVersion).values({ ...draft, ...change });
    expect(await violatedBy(write)).toBe(constraint);
  });

  it("keeps the published text while the next version is a draft", async () => {
    await db.insert(questionVersion).values(published);
    await db.insert(questionVersion).values({ ...draft, version: 2, prompt: "New text" });

    const [live] = await db
      .select()
      .from(questionVersion)
      .where(and(eq(questionVersion.questionId, "q1"), eq(questionVersion.status, "published")));
    expect(live).toMatchObject(published);
  });

  it("records when a version was last edited", async () => {
    const longAgo = new Date("2020-01-01");
    await db.insert(questionVersion).values({ ...draft, updatedAt: longAgo });
    await db.update(questionVersion).set({ prompt: "New text", updatedBy: "admin-1" });

    const [saved] = await db.select().from(questionVersion);
    expect(saved.updatedBy).toBe("admin-1");
    expect(saved.updatedAt.getTime()).toBeGreaterThan(longAgo.getTime());
  });

  it("allows a draft with missing texts", async () => {
    const write = db.insert(questionVersion).values({ ...draft, explanation: "" });
    expect(await violatedBy(write)).toBeUndefined();
  });

  it.each(["published", "draft"] as const)("allows one %s version at a time", async status => {
    await db.insert(questionVersion).values({ ...draft, status });
    const write = db.insert(questionVersion).values({ ...draft, status, version: 2 });

    expect(await violatedBy(write)).toBe(`question_version_one_${status}`);
  });

  it.each(["prompt", "explanation", "takeaway"])("rejects publishing a blank %s", async field => {
    const write = db.insert(questionVersion).values({ ...published, [field]: " \n" });
    expect(await violatedBy(write)).toBe("question_version_complete");
  });
});

describe("rules of validateCertification", () => {
  it.each([
    ["id that is not a slug", { id: "Demo 01" }, "certification_id_slug"],
    ["pass mark of 0", { passMark: 0 }, "certification_pass_mark_percentage"],
    ["pass mark over 100", { passMark: 101 }, "certification_pass_mark_percentage"],
    ["exam without questions", { examQuestions: 0 }, "certification_exam_positive"],
    ["exam without time", { examMinutes: 0 }, "certification_exam_positive"],
    ["no mock exam length", { mockLengths: [] }, "certification_mock_lengths_present"],
  ])("rejects a certification with %s", async (_, change, constraint) => {
    const write = db.insert(certification).values({ ...demo, id: "demo-02", ...change });
    expect(await violatedBy(write)).toBe(constraint);
  });

  it.each([0, 101])("rejects a domain weight of %i", async weight => {
    const write = db.insert(domain).values({ ...network, key: "ops", weight });
    expect(await violatedBy(write)).toBe("domain_weight_percentage");
  });

  it("rejects a flashcard id that would break a transfer code", async () => {
    const card = { certificationId, position: 0, category: "Ports", front: "HTTPS", back: "443" };
    const write = db.insert(flashcard).values({ ...card, id: "c:1" });
    expect(await violatedBy(write)).toBe("flashcard_id_transferable");
  });

  it("rejects a repeated domain key", async () => {
    const write = db.insert(domain).values({ ...network, position: 2 });
    expect(await violatedBy(write)).toBe("domain_certification_id_key_pk");
  });

  it.each([
    ["repeated id", { id: "q1" }, "question_certification_id_id_pk"],
    ["id with a colon", { id: "q:2" }, "question_id_transferable"],
    ["id with a semicolon", { id: "q;2" }, "question_id_transferable"],
    ["id with a dot", { id: "q.2" }, "question_id_transferable"],
    ["level out of range", { level: 4 }, "question_level_range"],
    ["unknown domain", { domainKey: "ops", taskCode: null }, "question_domain_fk"],
    ["unknown task", { taskCode: "N-X" }, "question_task_fk"],
    ["task of another domain", { domainKey: "sec" }, "question_task_fk"],
  ])("rejects a question with %s", async (_, change, constraint) => {
    const write = db.insert(question).values({ ...q1, id: "q2", ...change });
    expect(await violatedBy(write)).toBe(constraint);
  });

  it("accepts the same question id in another certification", async () => {
    const other = { certificationId: "demo-02" };
    await db.insert(certification).values({ ...demo, id: "demo-02" });
    await db.insert(domain).values({ ...network, ...other });
    await db.insert(task).values({ ...routing, ...other });

    const write = db.insert(question).values({ ...q1, ...other });
    expect(await violatedBy(write)).toBeUndefined();
  });
});
