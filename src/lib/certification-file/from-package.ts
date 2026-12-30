import { buildBank } from "@/lib/bank";
import type { Certification, Question } from "@/types";
import type { CertificationFileInput } from "./schema";

type FileQuestion = CertificationFileInput["questions"][number];

/** Converts a certification from `src/certifications` to the JSON format. */
export function toCertificationFile(cert: Certification): CertificationFileInput {
  const { byId } = buildBank(cert).conceptIndex;
  const conceptIds = new Map(cert.concepts.map(c => [c.l, slugify(c.l)]));

  return {
    id: cert.id,
    code: cert.code,
    vendor: cert.vendor,
    locale: cert.locale,
    name: cert.name,
    passMark: cert.passMark,
    exam: cert.exam,
    domains: cert.domains.map(({ full, ...domain }) => ({ ...domain, fullName: full })),
    tasks: Object.entries(cert.taskLabels).map(([code, label]) => ({
      code,
      domain: domainOfTask(cert, code),
      label,
    })),
    concepts: cert.concepts.map(c => ({
      id: conceptIds.get(c.l)!,
      label: c.l,
      keywords: c.w,
    })),
    // Saved review dates refer to a card by its position: see `buildDeck`.
    flashcards: cert.cards.map((c, i) => ({ id: `c${i}`, category: c.c, front: c.f, back: c.b })),
    questions: cert.questions.map(q => ({
      id: q.id,
      domain: q.d,
      task: cert.tasks[q.id],
      level: q.lvl,
      ...toChoice(q),
      explanation: q.e,
      takeaway: q.k,
      concepts: (byId[q.id] ?? []).map(label => conceptIds.get(label)!),
    })),
  };
}

const slugify = (label: string): string =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The package does not say it: a task belongs to the domain of its questions. */
function domainOfTask(cert: Certification, code: string): string {
  const question = cert.questions.find(q => cert.tasks[q.id] === code);
  if (!question) throw new Error(`Task ${code} has no questions, so its domain is unknown`);
  return question.d;
}

function toChoice(q: Question): Pick<FileQuestion, "type" | "prompt" | "content" | "solution"> {
  const optionId = (index: number) => String.fromCharCode("a".charCodeAt(0) + index);
  const options = q.o.map((text, i) => ({ id: optionId(i), text }));
  const solution = { correct: q.a.map(optionId) };
  return q.multi
    ? {
        type: "multiple-choice",
        prompt: q.q,
        content: { options, pick: q.a.length },
        solution,
      }
    : { type: "single-choice", prompt: q.q, content: { options }, solution };
}
