import { apiRoute, parseInput } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { getSessionResult } from "@/server/study/results";
import { type RouteContext, sessionParams } from "@/server/study/route-params";

export const GET = apiRoute(async (request, { params }: RouteContext) => {
  const user = await requireUser(request.headers);
  const { id } = parseInput(await params, sessionParams);
  return getSessionResult(getDatabase(), user.id, id);
});
