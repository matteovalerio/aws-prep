import { preferencesUpdate } from "@/lib/preferences";
import { getPreferences, updatePreferences } from "@/server/account/preferences";
import { apiRoute, readJson } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";

export const GET = apiRoute(async request => {
  const user = await requireUser(request.headers);
  return getPreferences(getDatabase(), user.id);
});

export const PATCH = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const update = await readJson(request, preferencesUpdate);
  return updatePreferences(getDatabase(), user.id, update);
});
