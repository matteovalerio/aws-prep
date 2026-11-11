import { describe, expect, it } from "vitest";
import { certifications, loadCertification } from "@/certifications/registry";
import { buildBank } from "@/lib/bank";
import { buildExam } from "@/lib/session";
import { validateCertification } from "@/lib/validate";

/* Runs against every registered certification, so a new package is
   checked as soon as it is added to the registry. */
describe.each(certifications)("certification $id", (meta) => {
  it("is structurally valid", async () => {
    const cert = await loadCertification(meta.id);
    expect(cert.id).toBe(meta.id);
    expect(validateCertification(cert)).toEqual([]);
  });

  it("has enough questions per domain for a full mock exam", async () => {
    const cert = await loadCertification(meta.id);
    const full = Math.max(...cert.exam.mockLengths);
    cert.domains.forEach((d) => {
      const size = cert.questions.filter((q) => q.d === d.key).length;
      expect(size, d.key).toBeGreaterThanOrEqual(Math.round((d.weight / 100) * full));
    });
  });

  it("builds domain-weighted mock exams without duplicates", async () => {
    const bank = buildBank(await loadCertification(meta.id));
    const n = bank.cert.exam.questions;
    const set = buildExam(bank, n, {});
    expect(new Set(set.map((q) => q.id)).size).toBe(set.length);
    expect(Math.abs(set.length - n)).toBeLessThanOrEqual(bank.cert.domains.length);
    bank.cert.domains.forEach((d) => {
      const share = set.filter((q) => q.d === d.key).length;
      expect(Math.abs(share - (d.weight / 100) * n), d.key).toBeLessThanOrEqual(1.5);
    });
  });
});

it("ids are unique across the registry", () => {
  expect(new Set(certifications.map((c) => c.id)).size).toBe(certifications.length);
});

it("SAA-C03 keeps its 253 questions", async () => {
  expect((await loadCertification("saa-c03")).questions).toHaveLength(253);
});
