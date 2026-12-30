import { rulesQuery } from "@/lib/study/rules";
import { apiRoute, readQuery } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { listRules } from "@/server/study/rules";

export const GET = apiRoute(async request => {
  await requireUser(request.headers);
  return listRules(getDatabase(), readQuery(request, rulesQuery));
});
