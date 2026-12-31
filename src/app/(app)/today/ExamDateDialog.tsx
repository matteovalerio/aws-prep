import { signInAgain } from "../sign-in-again";
import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { dayIn } from "@/lib/study/days";
import { Button } from "@/ui/Button";
import { Dialog } from "@/ui/Dialog";
import { TextField } from "@/ui/Field";
import { useSaveExamDate } from "./use-save-exam-date";

/** Further away than this it is a typing mistake. */
const MAX_YEARS = 10;

const browserToday = () => {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return dayIn(timeZone)(new Date());
};

export function ExamDateDialog({
  certificationId,
  savedDay,
  onSaved,
  onClose,
}: {
  certificationId: string;
  savedDay?: string;
  onSaved: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("ExamDateDialog");
  const today = browserToday();
  const [day, setDay] = useState(savedDay ?? "");
  const { save, saving, problem } = useSaveExamDate(certificationId, () => {
    onClose();
    onSaved();
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save(day);
  };

  return (
    <Dialog title={t("title")} onClose={onClose}>
      <p className="text-ink-soft">{t("text")}</p>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <TextField
          label={t("day")}
          type="date"
          required
          min={today}
          max={`${Number(today.slice(0, 4)) + MAX_YEARS}-12-31`}
          value={day}
          onChange={event => setDay(event.target.value)}
        />
        <p role="alert" className="text-small text-on-warning-soft empty:hidden">
          {problem && t.rich(problem, signInAgain)}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          {savedDay && (
            <Button variant="danger" aria-disabled={saving} onClick={() => save(null)}>
              {t("remove")}
            </Button>
          )}
          <Button variant="neutral" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" aria-disabled={saving}>
            {t("save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
