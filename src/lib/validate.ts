import type { Certification } from "@/types";

/** Checks the domains as a whole. `usedKeys` are the domains that have at least one question. */
export function domainProblems(
  domains: { key: string; weight: number }[],
  usedKeys: Set<string>,
): string[] {
  const problems: string[] = [];
  const weight = domains.reduce((sum, d) => sum + d.weight, 0);
  if (weight !== 100) problems.push(`domain weights sum to ${weight}, expected 100`);
  for (const { key } of domains) {
    if (!usedKeys.has(key)) problems.push(`domain "${key}" has no questions`);
  }
  return problems;
}

/** Structural checks for a certification package. Returns human-readable problems; empty means valid. */
export function validateCertification(cert: Certification): string[] {
  const errs: string[] = [];
  const domainKeys = new Set(cert.domains.map(d => d.key));
  if (domainKeys.size !== cert.domains.length) errs.push("duplicate domain keys");
  errs.push(...domainProblems(cert.domains, new Set(cert.questions.map(q => q.d))));
  if (!/^[a-z0-9-]+$/.test(cert.id)) errs.push(`id "${cert.id}" must be a lowercase slug`);
  if (cert.passMark <= 0 || cert.passMark > 100) errs.push("passMark must be a percentage");
  if (cert.exam.questions <= 0 || cert.exam.minutes <= 0) errs.push("exam format must be positive");
  if (!cert.exam.mockLengths.length) errs.push("at least one mock exam length is required");

  const ids = new Set<string>();
  cert.questions.forEach(q => {
    const at = `question ${q.id}`;
    if (ids.has(q.id)) errs.push(`${at}: duplicate id`);
    ids.add(q.id);
    /* ids are used as keys in the packed transfer code */
    if (/[:;.]/.test(q.id)) errs.push(`${at}: id must not contain ":", ";" or "."`);
    if (!domainKeys.has(q.d)) errs.push(`${at}: unknown domain "${q.d}"`);
    if (![1, 2, 3].includes(q.lvl)) errs.push(`${at}: lvl must be 1, 2 or 3`);
    if (q.o.length < 2) errs.push(`${at}: needs at least two options`);
    if (new Set(q.o).size !== q.o.length) errs.push(`${at}: duplicate options`);
    if (!q.a.length || q.a.length >= q.o.length) errs.push(`${at}: bad number of answers`);
    if (new Set(q.a).size !== q.a.length) errs.push(`${at}: duplicate answer indexes`);
    if (q.a.some(i => !Number.isInteger(i) || i < 0 || i >= q.o.length))
      errs.push(`${at}: answer index out of range`);
    if (!!q.multi !== q.a.length > 1)
      errs.push(`${at}: "multi" must be set exactly when there are several answers`);
    if (!q.q.trim() || !q.e.trim() || !q.k.trim()) errs.push(`${at}: empty text`);
  });
  Object.entries(cert.tasks).forEach(([id, task]) => {
    if (!ids.has(id)) errs.push(`tasks: unknown question id "${id}"`);
    if (!cert.taskLabels[task])
      errs.push(`tasks: question ${id} maps to unlabelled task "${task}"`);
  });
  (cert.conceptSnapshot || "")
    .split(";")
    .filter(Boolean)
    .forEach(row => {
      const [id, v] = row.split(":");
      if (!ids.has(id)) errs.push(`conceptSnapshot: unknown question id "${id}"`);
      (v ? v.split(",") : []).forEach(n => {
        if (!cert.concepts[Number(n)])
          errs.push(`conceptSnapshot: ${id} points to missing concept ${n}`);
      });
    });
  return errs;
}
