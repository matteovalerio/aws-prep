import "server-only";
import { and, asc, eq } from "drizzle-orm";
import type { ExamDay } from "@/lib/study/plan";
import { computeProgress, type StudyProgress } from "@/lib/study/progress";
import { type SessionSummary, summarizeSessions } from "@/lib/study/results";
import { task, userExamDate } from "../db/schema";
import type { Database } from "../db/types";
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
  return computeProgress({
    domains: await readDomains(db, id),
    tasks: await readTaskCodes(db, id),
    questions: await readQuestionPool(db, id),
    answers: await readAnswers(db, userId, id),
    exam: await readExamDay(db, userId, id),
    timeZone,
    now,
  });
}

/** Every completed session, from the latest. */
export async function listSessions(
  db: Database,
  userId: string,
  certificationId: string,
  now = new Date(),
): Promise<SessionSummary[]> {
  await submitExpiredExams(db, userId, now);
  return summarizeSessions(await readAnswers(db, userId, certificationId));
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
