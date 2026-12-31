import { useTranslations } from "next-intl";
import { dayIn, daysBetween } from "@/lib/study/days";
import type { SessionSummary } from "@/lib/study/results";
import type { ExamInfo } from "@/server/content/exam-info";
import { ButtonLink } from "@/ui/Button";
import { sectionPath } from "../app/sections";

export function MockExamInvite({
  certificationId,
  info,
  sessions,
}: {
  certificationId: string;
  info: ExamInfo;
  /** From the latest. */
  sessions: SessionSummary[];
}) {
  const t = useTranslations("MockExamInvite");
  const last = sessions.find(s => s.kind === "exam");
  return (
    <section
      aria-labelledby="mock-exam"
      className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-6"
    >
      <div className="flex-[1_1_20rem]">
        <h2 id="mock-exam" className="text-heading">
          {t("title")}
        </h2>
        <p className="mt-1 text-compact text-ink-muted">
          {t("text", { questions: info.questions, minutes: info.minutes })}{" "}
          {last && <LastExam exam={last} />}
        </p>
      </div>
      <ButtonLink variant="secondary" href={sectionPath(certificationId, "exam")}>
        {t("open")}
      </ButtonLink>
    </section>
  );
}

function LastExam({ exam }: { exam: SessionSummary }) {
  const t = useTranslations("MockExamInvite");
  const dayOf = dayIn(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  const days = daysBetween(dayOf(exam.endedAt), dayOf(new Date()));
  if (exam.percent === null) return t("lastPending", { days });
  return t("last", { share: exam.percent / 100, days });
}
