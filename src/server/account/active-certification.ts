import "server-only";
import { getCurrentUser } from "../auth/current-user";
import { getDatabase } from "../db/client";
import { getPreferences, updatePreferences } from "./preferences";

/** Null when nobody is signed in, or the user has not chosen yet. */
export async function getActiveCertification(headers: Headers): Promise<string | null> {
  const user = await getCurrentUser(headers);
  if (!user) return null;
  const { activeCertificationId } = await getPreferences(getDatabase(), user.id);
  return activeCertificationId;
}

/** Does nothing when nobody is signed in. */
export async function saveActiveCertification(headers: Headers, id: string): Promise<void> {
  const user = await getCurrentUser(headers);
  if (user) await updatePreferences(getDatabase(), user.id, { activeCertificationId: id });
}
