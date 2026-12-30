import type { z } from "zod";
import { type CertificationFile, certificationFile } from "./schema";

export type { CertificationFile, CertificationFileInput } from "./schema";

/** Either the certification or human-readable problems, one per line of the list. */
export type ParsedCertificationFile =
  { file: CertificationFile; problems?: undefined } | { file?: undefined; problems: string[] };

export function parseCertificationFile(input: unknown): ParsedCertificationFile {
  const result = certificationFile.safeParse(input, { error: explain });
  if (result.success) return { file: result.data };

  return {
    problems: result.error.issues.map(({ path, message }) =>
      path.length ? `${describePath(input, path)}: ${message}` : message,
    ),
  };
}

/** Clearer words for two of Zod's own messages. */
const explain: z.core.$ZodErrorMap = issue => {
  if (issue.code === "invalid_type" && issue.input === undefined) return "is missing";
  if (issue.code === "invalid_key") return 'must be under a language tag such as "en" or "pt-BR"';
  return undefined;
};

/** Names list items by id, since "questions[s01]" is easier to find than "questions[0]". */
function describePath(input: unknown, path: PropertyKey[]): string {
  let value = input;
  let description = "";
  for (const step of path) {
    value = (value as Record<PropertyKey, unknown> | undefined)?.[step];
    if (typeof step === "number") description += `[${itemName(value) ?? step}]`;
    else description += description ? `.${String(step)}` : String(step);
  }
  return description;
}

function itemName(item: unknown): string | undefined {
  if (typeof item !== "object" || item === null) return undefined;
  const { id, key, code } = item as Record<string, unknown>;
  return [id, key, code].find(name => typeof name === "string" && name !== "") as
    | string
    | undefined;
}
