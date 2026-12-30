import { sessionRequest } from "@/lib/study/session";
import { apiRoute, readJson } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { createSession } from "@/server/study/sessions";

export const POST = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const wanted = await readJson(request, sessionRequest);
  return createSession(getDatabase(), user.id, wanted);
});
