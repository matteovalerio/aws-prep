import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/ui/Button";
import { SignInCard } from "./SignInCard";
import { useCountdown } from "./use-countdown";
import { useRequestLink } from "./use-request-link";

/** Time for the email to arrive, before asking for another one. */
const WAIT_SECONDS = 45;

export function CheckMail({
  email,
  next,
  onChangeEmail,
}: {
  email: string;
  next: string;
  onChangeEmail: () => void;
}) {
  const t = useTranslations("CheckMail");
  const tProblem = useTranslations("LinkProblem");
  const [sentAgain, setSentAgain] = useState(false);
  const { secondsLeft, restart } = useCountdown(WAIT_SECONDS);
  const { request, sending, problem } = useRequestLink(next, () => {
    setSentAgain(true);
    restart();
  });
  const title = useRef<HTMLHeadingElement>(null);
  // The form that led here is gone, and the keyboard focus with it.
  useEffect(() => title.current?.focus(), []);

  const isWaiting = secondsLeft > 0;
  const sendAgain = () => {
    if (isWaiting) return;
    setSentAgain(false);
    request(email);
  };

  return (
    <SignInCard>
      <MailIcon />
      <div>
        <h1 ref={title} tabIndex={-1} className="text-title-sm outline-none">
          {t("title")}
        </h1>
        <p className="mt-1 wrap-anywhere text-ink-muted">
          {t.rich("text", {
            email,
            strong: chunks => <strong className="text-ink">{chunks}</strong>,
          })}
        </p>
      </div>
      <p className="rounded-panel bg-page p-4 text-compact text-ink-soft">
        {t("notFound")} {isWaiting ? t("wait", { seconds: secondsLeft }) : t("askAgain")}
      </p>
      <p role="status" className="text-small text-on-success-soft empty:hidden">
        {sentAgain && t("sentAgain")}
      </p>
      <p role="alert" className="text-small text-on-warning-soft empty:hidden">
        {problem && tProblem(problem)}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" aria-disabled={isWaiting || sending} onClick={sendAgain}>
          {sending ? t("sending") : t("sendAgain")}
        </Button>
        <Button variant="neutral" onClick={onChangeEmail}>
          {t("changeEmail")}
        </Button>
      </div>
    </SignInCard>
  );
}

function MailIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-10 stroke-accent-line"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}
