import { useFormatter, useTranslations } from "next-intl";
import { formatDuration } from "@/i18n/format-duration";
import type { SessionState } from "@/lib/study/session";
import { Button } from "@/ui/Button";
import { Dialog } from "@/ui/Dialog";

interface EndDialogProps {
  busy: boolean;
  failed: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function SubmitDialog({
  marks,
  secondsLeft,
  busy,
  failed,
  onClose,
  onConfirm,
}: EndDialogProps & { marks: SessionState["questions"]; secondsLeft: number }) {
  const t = useTranslations("SubmitDialog");
  const format = useFormatter();
  const blank = marks.filter(mark => !mark.answered).length;
  const flagged = marks.filter(mark => mark.flagged).length;
  const strong = (chunks: React.ReactNode) => <strong>{chunks}</strong>;
  return (
    <Dialog title={t("title")} onClose={onClose}>
      <p className="text-ink-soft">
        {blank > 0 ? t.rich("blank", { count: blank, strong }) : t("complete")}{" "}
        {flagged > 0 && t.rich("flagged", { count: flagged, strong })}{" "}
        {t("timeLeft", { time: formatDuration(format, secondsLeft) })}
      </p>
      <Failure>{failed && t("failed")}</Failure>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onClose} disabled={busy}>
          {t("continue")}
        </Button>
        <Button variant="neutral" onClick={onConfirm} disabled={busy}>
          {blank > 0 ? t("submitAnyway") : t("submit")}
        </Button>
      </div>
    </Dialog>
  );
}

export function QuitDialog({ busy, failed, onClose, onConfirm }: EndDialogProps) {
  const t = useTranslations("QuitDialog");
  return (
    <Dialog title={t("title")} onClose={onClose}>
      <p className="text-ink-soft">{t("text")}</p>
      <Failure>{failed && t("failed")}</Failure>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onClose} disabled={busy}>
          {t("continue")}
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {t("quit")}
        </Button>
      </div>
    </Dialog>
  );
}

function Failure({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-small text-on-warning-soft empty:hidden">
      {children}
    </p>
  );
}
