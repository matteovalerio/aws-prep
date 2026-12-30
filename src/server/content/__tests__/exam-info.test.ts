import { beforeAll, expect, it } from "vitest";
import { certificationTranslation, domainTranslation } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import type { Database } from "../../db/types";
import { certificationId, saveDemoCertification } from "../../study/__tests__/study-client";
import { getExamInfo } from "../exam-info";

let db: Database;

beforeAll(async () => {
  db = await createTestDatabase();
  await saveDemoCertification(db);
  await db.insert(certificationTranslation).values({
    certificationId,
    locale: "it",
    name: "",
    scoringNote: "Nota",
    facts: "",
  });
  await db
    .insert(domainTranslation)
    .values({ certificationId, domainKey: "sec", locale: "it", label: "Sicurezza", fullName: "" });
});

it("describes the exam in the language asked for", async () => {
  expect(await getExamInfo(db, certificationId, "it")).toEqual({
    locale: "en",
    passMark: 70,
    questions: 10,
    minutes: 20,
    mockLengths: [5, 10],
    scoringNote: "Nota",
    scoringNoteLocale: "it",
    domains: [
      { key: "net", label: "", weight: 60 },
      { key: "sec", label: "Sicurezza", weight: 40 },
    ],
  });
});

it("keeps the exam's own texts where there is no translation", async () => {
  const info = await getExamInfo(db, certificationId, "fr");
  expect(info).toMatchObject({ scoringNote: "", scoringNoteLocale: "en" });
  expect(info?.domains.map(d => d.label)).toEqual(["", ""]);
});

it("finds nothing for a certification that was never imported", async () => {
  expect(await getExamInfo(db, "unknown", "it")).toBeNull();
});
