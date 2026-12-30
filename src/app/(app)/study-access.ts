import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getPageUser } from "@/server/auth/current-user";
import { getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { sectionPath } from "./app/sections";

/** Null without sign-in, or until the certification is in the database. */
export async function findStudyAccess(certificationId: string) {
  const user = await getPageUser(await headers());
  const info = user && (await getExamInfo(getDatabase(), certificationId, await getLocale()));
  return info ? { user, info } : null;
}

/** For the screens inside Study: who cannot use them goes to the section, which says why. */
export async function requireStudyAccess(certificationId: string) {
  return (
    (await findStudyAccess(certificationId)) ?? redirect(sectionPath(certificationId, "study"))
  );
}
