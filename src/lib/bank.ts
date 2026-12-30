import type { Certification, Domain, Question } from "@/types";

export interface ConceptIndex {
  /** Concept label -> question ids. */
  byConcept: Record<string, string[]>;
  /** Question id -> concept labels. */
  byId: Record<string, string[]>;
}

/** A certification plus the lookups the app needs, computed once. */
export interface Bank {
  cert: Certification;
  domainKeys: string[];
  domains: Record<string, Domain>;
  questionsById: Map<string, Question>;
  conceptIndex: ConceptIndex;
}

/* The snapshot freezes the mapping for the original bank so that
   rewording a question never moves its history to another concept; any
   question not in the snapshot is indexed from its text. */
function buildConceptIndex(cert: Certification): ConceptIndex {
  const byConcept: Record<string, string[]> = {};
  const byId: Record<string, string[]> = {};
  const snap: Record<string, number[]> = {};
  (cert.conceptSnapshot || "")
    .split(";")
    .filter(Boolean)
    .forEach(row => {
      const [id, v] = row.split(":");
      snap[id] = v ? v.split(",").map(Number) : [];
    });
  cert.questions.forEach(q => {
    const text = `${q.q} ${q.k} ${q.e}`.toLowerCase();
    const hits =
      snap[q.id] ||
      cert.concepts.map((_, i) => i).filter(i => cert.concepts[i].w.some(k => text.includes(k)));
    hits.forEach(i => {
      const concept = cert.concepts[i];
      if (!concept) return;
      (byConcept[concept.l] = byConcept[concept.l] || []).push(q.id);
      (byId[q.id] = byId[q.id] || []).push(concept.l);
    });
  });
  return { byConcept, byId };
}

export function buildBank(cert: Certification): Bank {
  return {
    cert,
    domainKeys: cert.domains.map(d => d.key),
    domains: Object.fromEntries(cert.domains.map(d => [d.key, d])),
    questionsById: new Map(cert.questions.map(q => [q.id, q])),
    conceptIndex: buildConceptIndex(cert),
  };
}

/** Seconds allowed per question, the same ratio as the real exam. */
export const secondsPerQuestion = (cert: Certification): number =>
  Math.round((cert.exam.minutes * 60) / cert.exam.questions);
