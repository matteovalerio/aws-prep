"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useState } from "react";
import { signInPath } from "@/lib/sign-in-paths";
import { Button } from "@/ui/Button";
import { openLink } from "../sign-in-link-api";

/** Uses the link up, once however many times the button is pressed. */
export function ConfirmForm({ token, next }: { token: string; next: string }) {
  const t = useTranslations("ConfirmForm");
  const [state, setState] = useState<"idle" | "entering" | "tooMany" | "failed">("idle");

  // The browser's back button can show this page as it was left, with the button still busy.
  useEffect(() => {
    const reset = () => setState("idle");
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const enter = async (event: FormEvent) => {
    event.preventDefault();
    if (state === "entering") return;
    setState("entering");
    const outcome = await openLink(token);
    if (outcome !== "used") setState(outcome);
    // The sign-in page opens `next` when the link worked, and says so when it did not.
    else window.location.replace(signInPath(next, { linkFailed: true }));
  };

  return (
    <form onSubmit={enter} className="flex flex-col gap-5">
      <p role="alert" className="text-small text-on-warning-soft empty:hidden">
        {(state === "tooMany" || state === "failed") && t(state)}
      </p>
      <Button type="submit" aria-disabled={state === "entering"}>
        {state === "entering" ? t("entering") : t("enter")}
      </Button>
    </form>
  );
}
