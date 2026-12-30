import { describe, expect, it } from "vitest";
import { chooseCertification } from "../active-certification";

const AVAILABLE = ["first", "second", "third"];

describe("chooseCertification", () => {
  it("respects the order of the preferences", () => {
    expect(chooseCertification(["third", "second"], AVAILABLE)).toBe("third");
  });

  it("skips what is missing or no longer exists", () => {
    expect(chooseCertification([null, undefined, "retired", "second"], AVAILABLE)).toBe("second");
  });

  it("falls back to the first available", () => {
    expect(chooseCertification([null, "retired"], AVAILABLE)).toBe("first");
  });
});
