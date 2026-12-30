import { questionUpdate } from "@/lib/study/session";
import { apiRoute, parseInput, readJson } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { questionParams, type RouteContext } from "@/server/study/route-params";
import { getSessionQuestion, updateSessionQuestion } from "@/server/study/session-questions";

export const GET = apiRoute(async (request, { params }: RouteContext) => {
  const user = await requireUser(request.headers);
  const { id, position } = parseInput(await params, questionParams);
  return getSessionQuestion(getDatabase(), user.id, id, position);
});

export const PATCH = apiRoute(async (request, { params }: RouteContext) => {
  const user = await requireUser(request.headers);
  const { id, position } = parseInput(await params, questionParams);
  const update = await readJson(request, questionUpdate);
  return updateSessionQuestion(getDatabase(), user.id, id, position, update);
});
