import { useTranslations } from "next-intl";
import type { SessionState } from "@/lib/study/session";
import { Button } from "@/ui/Button";
import { ProgressBar } from "@/ui/ProgressBar";

export function PracticeHeader({
  marks,
  position,
  busy,
  onQuit,
}: {
  marks: SessionState["questions"];
  position: number;
  busy: boolean;
  onQuit: () => void;
}) {
  const t = useTranslations("PracticeHeader");
  const total = marks.length;
  const graded = marks.filter(({ right }) => right !== null);
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-reading flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <Button variant="neutral" onClick={onQuit} disabled={busy}>
          {t("quit")}
        </Button>
        <div className="order-last flex-[1_1_100%] sm:order-none sm:flex-[1_1_12rem]">
          <h1 className="font-sans text-small font-semibold">
            {t("position", { position, total })}
          </h1>
          <ProgressBar
            label={t("progress")}
            value={marks.filter(({ answered }) => answered).length}
            max={total}
          />
        </div>
        {graded.length > 0 && (
          <p className="ml-auto text-small text-ink-soft">
            {t("right", {
              right: graded.filter(({ right }) => right).length,
              total: graded.length,
            })}
          </p>
        )}
      </div>
    </header>
  );
}
