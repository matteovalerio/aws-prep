import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { apiRoute, readQuery } from "@/server/api";
import { requireAdmin } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { getQuestionStats } from "@/server/study/question-stats";

/** The characters a question id cannot have, plus NUL, which Postgres rejects. */
const questionId = z
  .string()
  .max(100)
  .regex(/^[^:.;\0]+$/);

const query = z.object({ certificationId, questionId });

export const GET = apiRoute(async request => {
  await requireAdmin(request.headers);
  const wanted = readQuery(request, query);
  return getQuestionStats(getDatabase(), wanted.certificationId, wanted.questionId);
});
