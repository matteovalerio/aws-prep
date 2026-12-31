import { useTranslations } from "next-intl";
import type { FormEvent } from "react";
import { Button } from "@/ui/Button";
import { TextField } from "@/ui/Field";
import { SignInCard } from "./SignInCard";
import { useRequestLink } from "./use-request-link";

export function EmailForm({
  email,
  onEmail,
  next,
  linkFailed,
  takesFocus,
  onSent,
}: {
  email: string;
  onEmail: (email: string) => void;
  next: string;
  linkFailed: boolean;
  takesFocus: boolean;
  onSent: () => void;
}) {
  const t = useTranslations("EmailForm");
  const tProblem = useTranslations("LinkProblem");
  const { request, sending, problem } = useRequestLink(next, onSent);
  const reason = linkFailed ? "linkFailed" : "start";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    request(email);
  };

  return (
    <>
      <SignInCard>
        <div>
          <h1 className="text-title-sm">{t(`${reason}.title`)}</h1>
          <p className="mt-1 text-ink-muted">{t(`${reason}.text`)}</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <TextField
            label={t("email")}
            type="email"
            name="email"
            autoComplete="email"
            placeholder={t("placeholder")}
            required
            // The "change email" button is gone, and the keyboard focus with it.
            autoFocus={takesFocus}
            // What is sent must stay what is shown.
            readOnly={sending}
            value={email}
            onChange={event => onEmail(event.target.value)}
          />
          <p role="alert" className="text-small text-on-warning-soft empty:hidden">
            {problem && tProblem(problem)}
          </p>
          <Button type="submit" aria-disabled={sending}>
            {sending ? t("sending") : t(`${reason}.send`)}
          </Button>
        </form>
      </SignInCard>
      <p className="mt-5 text-center text-small text-ink-muted">
        {t.rich("oldVersion", { old: chunks => <a href="/">{chunks}</a> })}
      </p>
    </>
  );
}
