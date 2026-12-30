import { questionReport } from "@/lib/study/question-reports";
import { apiRoute, parseInput, readJson } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { reportQuestion } from "@/server/study/question-reports";
import { questionParams, type RouteContext } from "@/server/study/route-params";

export const POST = apiRoute(async (request, { params }: RouteContext) => {
  const user = await requireUser(request.headers);
  const { id, position } = parseInput(await params, questionParams);
  const report = await readJson(request, questionReport);
  return reportQuestion(getDatabase(), user.id, id, position, report);
});
