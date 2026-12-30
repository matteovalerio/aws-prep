import { describe, expect, it } from "vitest";
import saaC03 from "@/certifications/saa-c03";
import { validateCertification } from "@/lib/validate";

/* Only the rules that span several rows. The others have a test next to the database
   constraint or the question type that enforces them. */
describe("validateCertification", () => {
  it("rejects domain weights that do not sum to 100", () => {
    const [first, ...others] = saaC03.domains;
    const domains = [{ ...first, weight: first.weight + 1 }, ...others];

    expect(validateCertification({ ...saaC03, domains })).toEqual([
      "domain weights sum to 101, expected 100",
    ]);
  });

  it("rejects a domain without questions", () => {
    const questions = saaC03.questions.map(q => (q.d === "cost" ? { ...q, d: "sec" } : q));

    expect(validateCertification({ ...saaC03, questions })).toEqual([
      'domain "cost" has no questions',
    ]);
  });
});
