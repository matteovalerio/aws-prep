import type { ExamFormat } from "@/types";

export type ExamSize = "short" | "medium" | "full";

/** Which of the offered lengths a mock exam belongs to. It can have fewer questions than
    asked, when a domain does not have enough. */
export function examSize(
  questions: number,
  { mockLengths, questions: realLength }: Pick<ExamFormat, "mockLengths" | "questions">,
): ExamSize {
  const offered = mockLengths.toSorted((a, b) => a - b);
  const length = offered.find(n => n >= questions) ?? realLength;
  if (length >= realLength) return "full";
  return length === offered[0] ? "short" : "medium";
}

/** Whole minutes. The time per question is that of the real exam. */
export const examMinutes = (
  questions: number,
  { minutes, questions: realLength }: Pick<ExamFormat, "minutes" | "questions">,
): number => Math.round((minutes * questions) / realLength);
