import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { readNext } from "@/lib/sign-in-paths";
import { getPageUser } from "@/server/auth/current-user";
import { SignIn } from "./SignIn";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SignInPage");
  return { title: t("title") };
}

/** Better Auth adds `error` when the link in the email no longer works. */
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[] }>;
}) {
  const { next: parameter, error } = await searchParams;
  const next = readNext(parameter);
  if (await getPageUser(await headers())) redirect(next);
  return <SignIn next={next} linkFailed={error !== undefined} />;
}
