import "server-only";
import { getCurrentUser, getPageUser } from "../auth/current-user";
import { getDatabase } from "../db/client";
import { getPreferences, updatePreferences } from "./preferences";

/** Null when nobody is signed in, or the user follows the browser. */
export async function getAccountLocale(headers: Headers): Promise<string | null> {
  const user = await getPageUser(headers);
  if (!user) return null;
  const { locale } = await getPreferences(getDatabase(), user.id);
  return locale;
}

/** Does nothing when nobody is signed in. */
export async function saveAccountLocale(headers: Headers, locale: string): Promise<void> {
  const user = await getCurrentUser(headers);
  if (user) await updatePreferences(getDatabase(), user.id, { locale });
}
