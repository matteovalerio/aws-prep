/** Keeps the certification chosen in this browser, for who has no account or is signed out. */
export const CERTIFICATION_COOKIE = "certprep_certification";

/** The first preferred certification that still exists, otherwise the first available. */
export function chooseCertification(
  preferred: (string | null | undefined)[],
  available: string[],
): string {
  return preferred.find(id => typeof id === "string" && available.includes(id)) ?? available[0];
}
