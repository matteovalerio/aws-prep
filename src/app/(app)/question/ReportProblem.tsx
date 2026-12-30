import { useTranslations } from "next-intl";
import { useState } from "react";
import type { SessionQuestion } from "@/lib/study/session";
import { Button } from "@/ui/Button";
import { ReportDialog } from "./ReportDialog";

/** Opens the window where the learner reports a question. */
export function ReportProblem(props: {
  sessionId: string;
  question: SessionQuestion;
  /** Language of the question. */
  locale: string;
}) {
  const t = useTranslations("ReportProblem");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="neutral" onClick={() => setOpen(true)}>
        {t("open")}
      </Button>
      {open && <ReportDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
}
