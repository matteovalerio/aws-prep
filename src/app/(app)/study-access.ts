import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getPageUser } from "@/server/auth/current-user";
import { getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { sectionPath } from "./app/sections";

/** What stands between a visitor and the study screens, if anything. */
export async function findStudyAccess(certificationId: string) {
  const user = await getPageUser(await headers());
  if (!user) return { status: "signedOut" } as const;
  const info = await getExamInfo(getDatabase(), certificationId, await getLocale());
  if (!info) return { status: "notReady" } as const;
  return { status: "ready", user, info } as const;
}

/** For the screens inside Study: who cannot use them goes to the section, which says why. */
export async function requireStudyAccess(certificationId: string) {
  const access = await findStudyAccess(certificationId);
  if (access.status !== "ready") redirect(sectionPath(certificationId, "study"));
  return access;
}
