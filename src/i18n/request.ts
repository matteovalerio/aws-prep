import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { getAccountLocale } from "@/server/account/locale";
import { LOCALE_COOKIE } from "./locales";
import { browserLanguages, resolveLocale } from "./resolve-locale";

/** Read by next-intl on every request: the account's language, then this browser's. */
export default getRequestConfig(async () => {
  const requestHeaders = await headers();
  const locale = resolveLocale([
    await findAccountLocale(requestHeaders),
    (await cookies()).get(LOCALE_COOKIE)?.value,
    ...browserLanguages(requestHeaders.get("accept-language")),
  ]);
  const { default: messages } = await import(`./messages/${locale}.json`);
  // Right for days without a time, such as the exam date. The server does not know the user's zone.
  return { locale, messages, timeZone: "UTC" };
});

/** A page must open even when the account cannot be read: this browser's language is enough. */
async function findAccountLocale(requestHeaders: Headers): Promise<string | null> {
  try {
    return await getAccountLocale(requestHeaders);
  } catch (error) {
    console.error("Account language not read:", error);
    return null;
  }
}
