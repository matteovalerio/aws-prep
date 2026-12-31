import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ApiError } from "@/server/api";
import { getPageUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { sessionParams } from "@/server/study/route-params";
import { getSession } from "@/server/study/sessions";
import { sectionPath } from "./app/sections";

/** The session in a page's address, with its owner: a mock exam under "exam", any practice
    under "study". Without sign-in it opens the section, which says what is needed. */
export async function findSession(params: { cert: string; id: string }, section: "exam" | "study") {
  const user = await getPageUser(await headers());
  if (!user) redirect(sectionPath(params.cert, section));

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
