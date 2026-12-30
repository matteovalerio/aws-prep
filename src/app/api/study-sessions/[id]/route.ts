import { apiRoute, parseInput } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { type RouteContext, sessionParams } from "@/server/study/route-params";
import { getSession } from "@/server/study/sessions";

export const GET = apiRoute(async (request, { params }: RouteContext) => {
  const user = await requireUser(request.headers);
  const { id } = parseInput(await params, sessionParams);
  return getSession(getDatabase(), user.id, id);
});
