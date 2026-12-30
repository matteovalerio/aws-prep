"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/ui/Button";
import { Dialog } from "@/ui/Dialog";

export function DialogSample() {
  const t = useTranslations("UiPage.dialog");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div>
      <Button variant="neutral" onClick={() => setOpen(true)}>
        {t("open")}
      </Button>
      {open && (
        <Dialog title={t("question")} onClose={close}>
          <p className="text-ink-soft">{t("text")}</p>
          <div>
            <Button onClick={close}>{t("close")}</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
