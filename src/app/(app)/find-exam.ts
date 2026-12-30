import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ApiError } from "@/server/api";
import { getPageUser } from "@/server/auth/current-user";
import { getDatabase } from "@/server/db/client";
import { sessionParams } from "@/server/study/route-params";
import { getSession } from "@/server/study/sessions";
import { sectionPath } from "./app/sections";

/** The mock exam in a page's address, with its owner. Without sign-in it opens the mock
    exam section, which says what is needed. */
export async function findExam(params: { cert: string; id: string }) {
  const user = await getPageUser(await headers());
  if (!user) redirect(sectionPath(params.cert, "exam"));

  const { data } = sessionParams.safeParse(params);
  if (!data) notFound();
  const session = await getSession(getDatabase(), user.id, data.id).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  });
  if (session.kind !== "exam" || session.certificationId !== params.cert) notFound();
  return { user, session };
}
