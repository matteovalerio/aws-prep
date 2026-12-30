"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";
import { saveAccountLocale } from "@/server/account/locale";
import { LOCALE_COOKIE, LOCALES, type Locale } from "./locales";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Setting the cookie also makes Next.js render the current page again, in the new language. */
export async function chooseLocale(choice: Locale): Promise<void> {
  // Anyone can call a Server Action with any argument.
  const locale = z.enum(LOCALES).parse(choice);
  await saveAccountLocale(await headers(), locale);
  (await cookies()).set(LOCALE_COOKIE, locale, {
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
  });
}
