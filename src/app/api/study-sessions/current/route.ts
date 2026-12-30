import { z } from "zod";
import { certificationId } from "@/lib/certification-id";
import { apiRoute, parseInput } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { getOpenSession } from "@/server/study/sessions";

const query = z.object({ certificationId });

export const GET = apiRoute(async request => {
  const user = await requireUser(request.headers);
  const { searchParams } = new URL(request.url);
  const wanted = parseInput(Object.fromEntries(searchParams), query);
  return getOpenSession(getDatabase(), user.id, wanted.certificationId);
});
