"use server";

import { headers } from "next/headers";
import { getCertificationMeta } from "@/certifications/registry";
import { CERTIFICATION_COOKIE } from "@/lib/active-certification";
import { saveActiveCertification } from "@/server/account/active-certification";
import { rememberInBrowser } from "@/server/remember-in-browser";

/** Makes it the certification that /app opens, in this browser and in the account. */
export async function rememberCertification(certificationId: string): Promise<void> {
  // Anyone can call a Server Action with any argument.
  const meta = getCertificationMeta(certificationId);
  if (!meta) throw new Error("Unknown certification");
  await saveActiveCertification(await headers(), meta.id);
  await rememberInBrowser(CERTIFICATION_COOKIE, meta.id);
}
