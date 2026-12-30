import { expect, it } from "vitest";
import { taskTranslation } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import { certificationId, saveDemoCertification } from "../../study/__tests__/study-client";
import { getTaskLabels } from "../task-labels";

it("names the tasks in the language asked for, or in that of the exam", async () => {
  const db = await createTestDatabase();
  await saveDemoCertification(db);
  const original = await getTaskLabels(db, certificationId, "it");
  const [code, ...others] = Object.keys(original);
  await db
    .insert(taskTranslation)
    .values({ certificationId, taskCode: code, locale: "it", label: "Accesso sicuro" });

  const translated = await getTaskLabels(db, certificationId, "it");
  expect(translated[code]).toBe("Accesso sicuro");
  for (const other of others) expect(translated[other]).toBe(original[other]);
  expect(await getTaskLabels(db, certificationId, "en")).toEqual(original);
});
