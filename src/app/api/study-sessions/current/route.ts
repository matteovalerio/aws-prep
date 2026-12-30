import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { apiRoute, readQuery } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { getOpenSession } from "@/server/study/sessions";

const query = z.object({ certificationId });

export const GET = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const wanted = readQuery(request, query);
  return getOpenSession(getDatabase(), user.id, wanted.certificationId);
});
