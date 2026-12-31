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

/** `error` is there after using a link: who is still not signed in had one that no longer works. */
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
