import { cardRating } from "@/lib/study/flashcards";
import { apiRoute, readJson } from "@/server/api";
import { requireUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { rateCard } from "@/server/study/flashcards";

export const POST = apiRoute(async request => {
  const user = await requireUser(request.headers);
  return rateCard(getDatabase(), user.id, await readJson(request, cardRating));
});
