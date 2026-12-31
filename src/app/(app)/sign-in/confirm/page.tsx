import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { readNext, signInPath } from "@/lib/sign-in-paths";
import { SignInCard } from "../SignInCard";
import { ConfirmButton } from "./ConfirmButton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ConfirmSignInPage");
  return { title: t("title") };
}

/** Where the email leads. Only the button signs in: opening the page leaves the link unused. */
export default async function ConfirmSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; next?: string | string[] }>;
}) {
  const { token, next: parameter } = await searchParams;
  const next = readNext(parameter);
  if (typeof token !== "string") redirect(signInPath(next));
  const t = await getTranslations("ConfirmSignInPage");
  return (
    <SignInCard>
      <div>
        <h1 className="text-title-sm">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">{t("text")}</p>
      </div>
      <form action="/api/auth/magic-link/verify" className="flex flex-col">
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="callbackURL" value={next} />
        <input type="hidden" name="errorCallbackURL" value={signInPath(next)} />
        <ConfirmButton>{t("enter")}</ConfirmButton>
      </form>
    </SignInCard>
  );
}
