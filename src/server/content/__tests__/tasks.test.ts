import { expect, it } from "vitest";
import { taskTranslation } from "../../db/schema";
import { createTestDatabase } from "../../db/test-database";
import { certificationId, saveDemoCertification } from "../../study/__tests__/study-client";
import { getTasks } from "../tasks";

it("names the tasks in the language asked for, or in that of the exam", async () => {
  const db = await createTestDatabase();
  await saveDemoCertification(db);
  const original = await getTasks(db, certificationId, "it");
  const [first, ...others] = original;
  expect(first).toMatchObject({ code: "1.1", domain: "net" });
  await db
    .insert(taskTranslation)
    .values({ certificationId, taskCode: "1.1", locale: "it", label: "Accesso sicuro" });

  const translated = await getTasks(db, certificationId, "it");
  expect(translated).toEqual([{ ...first, label: "Accesso sicuro" }, ...others]);
  expect(await getTasks(db, certificationId, "en")).toEqual(original);
});
