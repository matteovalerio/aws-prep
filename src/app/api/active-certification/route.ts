import { z } from "zod";
import { getCertificationMeta } from "@/certifications/registry";
import { CERTIFICATION_COOKIE } from "@/lib/active-certification";
import { certificationId } from "@/lib/certification-id";
import { saveActiveCertification } from "@/server/account/active-certification";
import { ApiError, apiRoute, readJson } from "@/server/api";
import { rememberInBrowser } from "@/server/remember-in-browser";

const choice = z.strictObject({ certificationId });

/** Sets the certification that /app opens. Without an account it is kept in this browser only. */
export const PUT = apiRoute(async request => {
  const { certificationId: id } = await readJson(request, choice);
  if (!getCertificationMeta(id)) {
    throw new ApiError("invalid_input", [
      { path: "certificationId", code: "unknown_certification" },
    ]);
  }
  await rememberInBrowser(CERTIFICATION_COOKIE, id);
  await saveActiveCertification(request.headers, id);
  return { certificationId: id };
});
