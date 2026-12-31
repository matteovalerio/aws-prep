import "server-only";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getExamInfo } from "@/server/content/exam-info";
import { getDatabase } from "@/server/db/client";
import { sectionPath } from "./app/sections";
import { requirePageUser } from "./page-user";

/** What the study screens need. `path` is the page's own address, to come back to it after
    signing in. */
export async function findStudyAccess(certificationId: string, path: string) {
  const user = await requirePageUser(path);
  const info = await getExamInfo(getDatabase(), certificationId, await getLocale());
  if (!info) return { status: "notReady" } as const;
  return { status: "ready", user, info } as const;
}

/** For the screens inside Study: without questions they go to the section, which says why. */
export async function requireStudyAccess(certificationId: string, path: string) {
  const access = await findStudyAccess(certificationId, path);
  if (access.status !== "ready") redirect(sectionPath(certificationId, "study"));
  return access;
}
