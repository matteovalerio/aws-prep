import { sessionEnd } from "@/lib/study/session";
import { apiRoute, parseInput, readJson } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { type RouteContext, sessionParams } from "@/server/study/route-params";
import { endSession } from "@/server/study/sessions";

export const POST = apiRoute(async (request, { params }: RouteContext) => {
  const user = await requireUser(request.headers);
  const { id } = parseInput(await params, sessionParams);
  const { action } = await readJson(request, sessionEnd);
  return endSession(getDatabase(), user.id, id, action);
});
