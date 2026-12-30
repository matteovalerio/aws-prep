import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { apiRoute, readQuery } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { getCardsToStudy } from "@/server/study/flashcards";

const query = z.object({ certificationId, ahead: z.stringbool().default(false) });

export const GET = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const wanted = readQuery(request, query);
  return getCardsToStudy(getDatabase(), user.id, wanted.certificationId, wanted.ahead);
});
