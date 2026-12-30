import { and, eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { concept, conceptTranslation, questionConcept, questionVersion } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import { certificationId, saveDemoCertification } from "../../study/__tests__/study-client";
import { getConcepts } from "../concepts";

it("counts the published questions of each topic, named in the language asked for", async () => {
  const db = await createTestDatabase();
  await saveDemoCertification(db);
  await db.insert(concept).values([
    { certificationId, id: "queues", position: 1, label: "Queues", keywords: [] },
    { certificationId, id: "keys", position: 0, label: "Keys", keywords: [] },
    { certificationId, id: "unused", position: 2, label: "Unused", keywords: [] },
  ]);
  await db
    .insert(conceptTranslation)
    .values({ certificationId, conceptId: "keys", locale: "it", label: "Chiavi" });
  await db.insert(questionConcept).values(
    [
      ["q0", "keys"],
      ["q1", "keys"],
      ["q2", "keys"],
      ["q2", "queues"],
    ].map(([questionId, conceptId]) => ({ certificationId, questionId, conceptId })),
  );
  await db
    .update(questionVersion)
    .set({ status: "retired" })
    .where(
      and(
        eq(questionVersion.certificationId, certificationId),
        eq(questionVersion.questionId, "q0"),
      ),
    );

  expect(await getConcepts(db, certificationId, "it")).toEqual([
    { id: "keys", label: "Chiavi", questions: 2 },
    { id: "queues", label: "Queues", questions: 1 },
  ]);
  expect((await getConcepts(db, certificationId, "en"))[0].label).toBe("Keys");
});
