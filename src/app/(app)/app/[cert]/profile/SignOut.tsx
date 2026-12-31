"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { signInPath } from "@/lib/sign-in-paths";
import { Button } from "@/ui/Button";

export function SignOut() {
  const t = useTranslations("SignOut");
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");

  const signOut = async () => {
    if (state === "working") return;
    setState("working");
    const response = await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => null);
    // A full load, so that no page of this account stays in the browser's memory.
    if (response?.ok) window.location.assign(signInPath());
    else setState("failed");
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="neutral" aria-disabled={state === "working"} onClick={signOut}>
        {t("signOut")}
      </Button>
      <p role="alert" className="text-small text-on-warning-soft empty:hidden">
        {state === "failed" && t("failed")}
      </p>
    </div>
  );
}
