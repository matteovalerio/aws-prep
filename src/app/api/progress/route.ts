import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { timeZoneName } from "@/lib/study/days";
import { apiRoute, readQuery } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { getProgress } from "@/server/study/progress";

const query = z.object({ certificationId, timeZone: timeZoneName });

export const GET = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const wanted = readQuery(request, query);
  return getProgress(getDatabase(), user.id, wanted.certificationId, wanted.timeZone);
});
