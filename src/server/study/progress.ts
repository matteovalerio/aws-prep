import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { toHistory } from "@/lib/study/history";
import type { ExamDay } from "@/lib/study/plan";
import { computeProgress, type StudyProgress } from "@/lib/study/progress";
import { task, userExamDate } from "../db/schema";
import type { Database } from "../db/types";
import { readDeck } from "./flashcards";
import { readAnswers } from "./history";
import { readQuestionPool } from "./question-pool";
import { findCertification, readDomains, submitExpiredExams } from "./sessions";

export async function getProgress(
  db: Database,
  userId: string,
  certificationId: string,
  timeZone: string,
  now = new Date(),
): Promise<StudyProgress> {
  await submitExpiredExams(db, userId, now);
  const { id } = await findCertification(db, certificationId);
  const answers = await readAnswers(db, userId, id);
  return computeProgress({
    domains: await readDomains(db, id),
    tasks: await readTaskCodes(db, id),
    questions: await readQuestionPool(db, id),
    answers,
    exam: await readExamDay(db, userId, id),
    deck: await readDeck(db, userId, id, toHistory(answers)),
    timeZone,
    now,
  });
}

async function readTaskCodes(db: Database, certificationId: string): Promise<string[]> {
  const tasks = await db
    .select({ code: task.code })
    .from(task)
    .where(eq(task.certificationId, certificationId))
    .orderBy(asc(task.position));
  return tasks.map(t => t.code);
}

async function readExamDay(
  db: Database,
  userId: string,
  certificationId: string,
): Promise<ExamDay | null> {
  const [exam] = await db
    .select({ day: userExamDate.examDate, setAt: userExamDate.setAt })
    .from(userExamDate)
    .where(and(eq(userExamDate.userId, userId), eq(userExamDate.certificationId, certificationId)));
  return exam ?? null;
}
