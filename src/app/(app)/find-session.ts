import "server-only";
import { notFound } from "next/navigation";
import { ApiError } from "@/server/api";
import { getDatabase } from "@/server/db/client";
import { sessionParams } from "@/server/study/route-params";
import { getSession } from "@/server/study/sessions";
import { examPath, practicePath } from "./app/sections";
import { requirePageUser } from "./page-user";

/** The session in a page's address, with its owner: a mock exam under "exam", any practice
    under "study". Its result page is the one to come back to after
    signing in: from there an open session goes on. */
export async function findSession(params: { cert: string; id: string }, section: "exam" | "study") {
  const pathOf = section === "exam" ? examPath : practicePath;
  const user = await requirePageUser(pathOf(params.cert, params.id));

  const { data } = sessionParams.safeParse(params);
  if (!data) notFound();
  const session = await getSession(getDatabase(), user.id, data.id).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  });
  const sectionOfSession = session.kind === "exam" ? "exam" : "study";
  if (sectionOfSession !== section || session.certificationId !== params.cert) notFound();
  return { user, session };
}
