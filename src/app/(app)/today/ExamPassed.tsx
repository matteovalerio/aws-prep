import { signInAgain } from "../sign-in-again";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { sectionPath } from "../app/sections";
import { DayText } from "./DayText";
import { ExamDateDialog } from "./ExamDateDialog";
import { useSaveExamDate } from "./use-save-exam-date";

interface ExamPassedProps {
  certificationId: string;
  examDay: string;
  otherCertifications: { id: string; name: string }[];
  onDateSaved: () => void;
}

/** Once the exam day is over: how did it go, and what next? */
export function ExamPassed(props: ExamPassedProps) {
  const { certificationId, examDay, onDateSaved } = props;
  const t = useTranslations("ExamPassed");
  const [succeeded, setSucceeded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { save, saving, problem } = useSaveExamDate(certificationId, onDateSaved);
  if (succeeded) return <NextCertification {...props} />;
  return (
    <Card title={t("title")}>
      <p className="text-ink-soft">{t.rich("text", { date: () => <DayText day={examDay} /> })}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => setSucceeded(true)}>
          {t("succeeded")}
        </Button>
        <Button variant="secondary" onClick={() => setIsEditing(true)}>
          {t("newDate")}
        </Button>
        <Button variant="secondary" aria-disabled={saving} onClick={() => save(null)}>
          {t("noDate")}
        </Button>
        <p role="alert" className="text-small text-on-warning-soft empty:hidden">
          {problem && t.rich(`next.${problem}`, signInAgain)}
        </p>
      </div>
      {isEditing && (
        <ExamDateDialog
          certificationId={certificationId}
          onSaved={onDateSaved}
          onClose={() => setIsEditing(false)}
        />
      )}
    </Card>
  );
}

function NextCertification({ certificationId, otherCertifications, onDateSaved }: ExamPassedProps) {
  const t = useTranslations("ExamPassed.next");
  const { save, saving, problem } = useSaveExamDate(certificationId, onDateSaved);
  const text = useRef<HTMLParagraphElement>(null);
  // The button that led here is gone, and the keyboard focus with it.
  useEffect(() => text.current?.focus(), []);
  return (
    <Card title={t("title")}>
      <p ref={text} tabIndex={-1} className="text-ink-soft outline-none">
        {t(otherCertifications.length > 0 ? "others" : "noOthers")}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {otherCertifications.map(({ id, name }) => (
          <ButtonLink key={id} variant="secondary" href={sectionPath(id, "today")}>
            {name}
          </ButtonLink>
        ))}
        <Button variant="neutral" aria-disabled={saving} onClick={() => save(null)}>
          {t("removeDate")}
        </Button>
        <p role="alert" className="text-small text-on-warning-soft empty:hidden">
          {problem && t.rich(problem, signInAgain)}
        </p>
      </div>
    </Card>
  );
}
