import "server-only";
import { and, eq, inArray, ne } from "drizzle-orm";
import { DEFAULT_PREFERENCES, type Preferences, type PreferencesUpdate } from "@/lib/preferences";
import { ApiError, type ApiIssue } from "../api";
import { certification, userExamDate, userPreference } from "../db/schema";
import type { Database } from "../db/types";

export async function getPreferences(db: Database, userId: string): Promise<Preferences> {
  const [saved] = await db.select().from(userPreference).where(eq(userPreference.userId, userId));
  const dates = await db.select().from(userExamDate).where(eq(userExamDate.userId, userId));
  const { locale, theme, activeCertificationId } = saved ?? DEFAULT_PREFERENCES;
  return {
    locale,
    theme,
    activeCertificationId,
    examDates: Object.fromEntries(dates.map(d => [d.certificationId, d.examDate])),
  };
}

export async function updatePreferences(
  db: Database,
  userId: string,
  update: PreferencesUpdate,
): Promise<Preferences> {
  const { examDates = {}, ...settings } = update;
  return db.transaction(async tx => {
    await rejectUnknownCertifications(tx, update);

    if (Object.keys(settings).length > 0) {
      await tx
        .insert(userPreference)
        .values({ userId, ...settings })
        .onConflictDoUpdate({ target: userPreference.userId, set: settings });
    }
    // Always in the same order, or two devices saving together could deadlock.
    for (const certificationId of Object.keys(examDates).sort()) {
      await saveExamDate(tx, userId, certificationId, examDates[certificationId]);
    }
    return getPreferences(tx, userId);
  });
}

async function rejectUnknownCertifications(
  db: Database,
  { activeCertificationId, examDates = {} }: PreferencesUpdate,
): Promise<void> {
  const requested = Object.keys(examDates).map(id => ({ id, path: `examDates.${id}` }));
  if (activeCertificationId) {
    requested.push({ id: activeCertificationId, path: "activeCertificationId" });
  }
  if (requested.length === 0) return;

  const ids = requested.map(r => r.id);
  const rows = await db
    .select({ id: certification.id })
    .from(certification)
    .where(inArray(certification.id, ids));
  const known = new Set(rows.map(r => r.id));
  const issues: ApiIssue[] = requested
    .filter(r => !known.has(r.id))
    .map(({ path }) => ({ path, code: "unknown_certification" }));
  if (issues.length > 0) throw new ApiError("invalid_input", issues);
}

async function saveExamDate(
  db: Database,
  userId: string,
  certificationId: string,
  examDate: string | null,
): Promise<void> {
  if (examDate === null) {
    await db
      .delete(userExamDate)
      .where(
        and(eq(userExamDate.userId, userId), eq(userExamDate.certificationId, certificationId)),
      );
    return;
  }
  await db
    .insert(userExamDate)
    .values({ userId, certificationId, examDate })
    .onConflictDoUpdate({
      target: [userExamDate.userId, userExamDate.certificationId],
      set: { examDate, setAt: new Date() },
      // Saving the same date again must not restart the study plan.
      setWhere: ne(userExamDate.examDate, examDate),
    });
}
