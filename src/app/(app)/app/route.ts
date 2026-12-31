import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { certifications } from "@/certifications/registry";
import { CERTIFICATION_COOKIE, chooseCertification } from "@/lib/active-certification";
import { getActiveCertification } from "@/server/account/active-certification";
import { sectionPath } from "./sections";

/** /app opens Today for the certification in use: the account's, then this browser's. */
export async function GET(): Promise<never> {
  const certificationId = chooseCertification(
    [
      await findAccountCertification(await headers()),
      (await cookies()).get(CERTIFICATION_COOKIE)?.value,
    ],
    certifications.map(c => c.id),
  );
  redirect(sectionPath(certificationId, "today"));
}

/** The app must open even when the account cannot be read. */
async function findAccountCertification(requestHeaders: Headers): Promise<string | null> {
  try {
    return await getActiveCertification(requestHeaders);
  } catch (error) {
    console.error("Account certification not read:", error);
    return null;
  }
}
