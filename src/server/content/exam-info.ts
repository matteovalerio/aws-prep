import "server-only";
import { and, asc, eq } from "drizzle-orm";
import type { ExamFormat } from "@/types";
import { certification, certificationTranslation, domain, domainTranslation } from "../db/schema";
import type { Database } from "../db/types";

/** What the mock exam screens say about a certification. */
export interface ExamInfo extends Pick<ExamFormat, "questions" | "minutes" | "mockLengths"> {
  /** Language of the questions. */
  locale: string;
  /** Percentage to aim for. */
  passMark: number;
  /** How the real exam is scored, in `scoringNoteLocale`. */
  scoringNote: string;
  scoringNoteLocale: string;
  domains: { key: string; label: string; weight: number }[];
}

/** Texts are in the language asked for where they are translated, otherwise in that of the
    exam. Null if the certification was never imported. */
export async function getExamInfo(
  db: Database,
  certificationId: string,
  locale: string,
): Promise<ExamInfo | null> {
  const [found] = await db
    .select({
      locale: certification.locale,
      passMark: certification.passMark,
      questions: certification.examQuestions,
      minutes: certification.examMinutes,
      mockLengths: certification.mockLengths,
      scoringNote: certification.scoringNote,
      translatedNote: certificationTranslation.scoringNote,
    })
    .from(certification)
    .leftJoin(
      certificationTranslation,
      and(
        eq(certificationTranslation.certificationId, certification.id),
        eq(certificationTranslation.locale, locale),
      ),
    )
    .where(eq(certification.id, certificationId));
  if (!found) return null;

  const { translatedNote, ...info } = found;
  return {
    ...info,
    scoringNote: translatedNote ?? info.scoringNote,
    scoringNoteLocale: translatedNote === null ? info.locale : locale,
    domains: await readDomainLabels(db, certificationId, locale),
  };
}

async function readDomainLabels(
  db: Database,
  certificationId: string,
  locale: string,
): Promise<ExamInfo["domains"]> {
  const rows = await db
    .select({
      key: domain.key,
      weight: domain.weight,
      label: domain.label,
      translatedLabel: domainTranslation.label,
    })
    .from(domain)
    .leftJoin(
      domainTranslation,
      and(
        eq(domainTranslation.certificationId, domain.certificationId),
        eq(domainTranslation.domainKey, domain.key),
        eq(domainTranslation.locale, locale),
      ),
    )
    .where(eq(domain.certificationId, certificationId))
    .orderBy(asc(domain.position));
  return rows.map(({ translatedLabel, label, ...row }) => ({
    ...row,
    label: translatedLabel ?? label,
  }));
}
