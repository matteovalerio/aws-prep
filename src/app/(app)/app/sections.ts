import type { SessionState } from "@/lib/study/session";

/** The segment each section has after the certification: "" is the certification's own address. */
export const SECTION_SEGMENTS = {
  today: "",
  study: "study",
  exam: "exam",
  progress: "progress",
  profile: "profile",
} as const;

export type Section = keyof typeof SECTION_SEGMENTS;

export const SECTIONS = Object.keys(SECTION_SEGMENTS) as Section[];

/** Where the new interface lives while the old one still answers at "/". It goes away with #15. */
const BASE_PATH = "/app";

export function sectionPath(certificationId: string, section: Section): string {
  const segment = SECTION_SEGMENTS[section];
  return `${BASE_PATH}/${certificationId}${segment && `/${segment}`}`;
}

/** The result of a mock exam. */
export const examPath = (certificationId: string, sessionId: string): string =>
  `${sectionPath(certificationId, "exam")}/${sessionId}`;

/** The result of a practice session of any kind. */
export const practicePath = (certificationId: string, sessionId: string): string =>
  `${sectionPath(certificationId, "study")}/${sessionId}`;

export const flashcardsPath = (certificationId: string): string =>
  `${sectionPath(certificationId, "study")}/flashcards`;

export const rulesPath = (certificationId: string): string =>
  `${sectionPath(certificationId, "study")}/rules`;

/** A mock exam in progress. */
export const examRunPath = (certificationId: string, sessionId: string): string =>
  `${examPath(certificationId, sessionId)}/run`;

/** A practice session in progress. */
export const practiceRunPath = (certificationId: string, sessionId: string): string =>
  `${practicePath(certificationId, sessionId)}/run`;

/** Where an open session goes on. */
export const runPath = ({
  id,
  certificationId,
  kind,
}: Pick<SessionState, "id" | "certificationId" | "kind">): string =>
  kind === "exam" ? examRunPath(certificationId, id) : practiceRunPath(certificationId, id);

/** The section that contains a page, from the segment after the certification in its address. */
export function findSection(segment = ""): Section | undefined {
  return SECTIONS.find(section => SECTION_SEGMENTS[section] === segment);
}
