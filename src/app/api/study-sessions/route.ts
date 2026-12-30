import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { sessionRequest } from "@/lib/study/session";
import { apiRoute, readJson, readQuery } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { listSessions } from "@/server/study/progress";
import { createSession } from "@/server/study/sessions";

const query = z.object({ certificationId });

export const GET = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const wanted = readQuery(request, query);
  return listSessions(getDatabase(), user.id, wanted.certificationId);
});

export const POST = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const wanted = await readJson(request, sessionRequest);
  return createSession(getDatabase(), user.id, wanted);
});
