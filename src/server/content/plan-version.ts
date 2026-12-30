import { isDeepStrictEqual } from "node:util";
import type { CertificationFile } from "@/lib/certification-file";

export type FileQuestion = CertificationFile["questions"][number];

export interface StoredTranslation {
  locale: string;
  prompt: string | null;
  content: unknown;
}

export interface StoredVersion {
  version: number;
  status: "draft" | "published" | "retired";
  type: string;
  prompt: string;
  content: unknown;
  solution: unknown;
  explanation: string;
  takeaway: string;
  /** User id, or null when the version came from an import. */
  updatedBy: string | null;
  translations: StoredTranslation[];
}

/** What an import does to the versions of one question. */
export interface VersionPlan {
  /** Version that receives the translations of the file, if any. */
  target: number | null;
  /** `target` is written from the file. Otherwise it already has the same text. */
  writes: boolean;
  /** `target` is now a draft from an earlier import, to delete before writing. */
  replacesDraft: boolean;
  /** Published version to retire before writing. */
  retires: number | null;
}

/** Returns null if writing would overwrite a draft that a person has edited. */
export function planVersion(question: FileQuestion, stored: StoredVersion[]): VersionPlan | null {
  const published = stored.find(v => v.status === "published");
  const draft = stored.find(v => v.status === "draft");
  const keep = { writes: false, replacesDraft: false, retires: null };

  if (question.status === "retired" && stored.length > 0) {
    return { ...keep, target: null, retires: published?.version ?? null };
  }

  const current = question.status === "published" ? published : draft;
  if (current && hasSameText(question, current)) return { ...keep, target: current.version };
  if (draft && draft.updatedBy !== null) return null;

  const lastVersion = Math.max(0, ...stored.map(v => v.version));
  return {
    target: draft?.version ?? lastVersion + 1,
    writes: true,
    replacesDraft: draft !== undefined,
    retires: question.status === "published" ? (published?.version ?? null) : null,
  };
}

/** Includes prompts and options already translated: learners answered on those too. */
function hasSameText(question: FileQuestion, stored: StoredVersion): boolean {
  const sameOriginal = (
    ["type", "prompt", "content", "solution", "explanation", "takeaway"] as const
  ).every(field => isDeepStrictEqual(question[field], stored[field]));

  return (
    sameOriginal &&
    stored.translations.every(({ locale, prompt, content }) => {
      const translation = question.translations[locale];
      if (!translation || prompt === null) return true;
      return translation.prompt === prompt && isDeepStrictEqual(translation.content, content);
    })
  );
}
