"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { saveAccountLocale } from "@/server/account/locale";
import { rememberInBrowser } from "@/server/remember-in-browser";
import { LOCALE_COOKIE, LOCALES, type Locale } from "./locales";

/** Setting the cookie also makes Next.js render the current page again, in the new language. */
export async function chooseLocale(choice: Locale): Promise<void> {
  // Anyone can call a Server Action with any argument.
  const locale = z.enum(LOCALES).parse(choice);
  await saveAccountLocale(await headers(), locale);
  await rememberInBrowser(LOCALE_COOKIE, locale);
}
