import "server-only";
import { and, eq, gt } from "drizzle-orm";
import type { QuestionReport } from "@/lib/study/question-reports";
import { ApiError } from "../api";
import { questionReport, user } from "../db/schema";
import type { Database } from "../db/types";
import { readAnswer, readQuestion } from "./session-questions";
import { findSession } from "./sessions";

const HOUR = 60 * 60 * 1000;
const MAX_REPORTS_PER_HOUR = 10;

/** Reports the question at that position, in the version the learner saw. */
export async function reportQuestion(
  db: Database,
  userId: string,
  sessionId: string,
  position: number,
  { proposedAnswer = null, ...report }: QuestionReport,
  now = new Date(),
): Promise<{ id: string }> {
  return db.transaction(async tx => {
    const session = await findSession(tx, userId, sessionId, now);
    const reported = await readQuestion(tx, session, position);

    await lockReportsOf(tx, userId);
    const recentReports = await countReportsSince(tx, userId, new Date(now.getTime() - HOUR));
    const [saved] = await tx
      .insert(questionReport)
      .values({
        ...report,
        userId,
        certificationId: session.certificationId,
        questionId: reported.questionId,
        version: reported.version,
        proposedAnswer: readAnswer(reported, proposedAnswer, "proposedAnswer"),
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: questionReport.id });

    // A repeated report is a conflict even over the limit, so that who sends it again after
    // a network error learns that it had arrived. The error undoes the insert.
    if (!saved) {
      throw new ApiError("conflict", [{ path: "reason", code: "already_reported" }]);
    }
    if (recentReports >= MAX_REPORTS_PER_HOUR) throw new ApiError("rate_limited");
    return saved;
  });
}

/** Makes simultaneous reports of the same learner wait, or they would all pass the limit. */
const lockReportsOf = (tx: Database, userId: string) =>
  tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");

const countReportsSince = (db: Database, userId: string, since: Date): Promise<number> =>
  db.$count(
    questionReport,
    and(eq(questionReport.userId, userId), gt(questionReport.createdAt, since)),
  );
