import { describe, expect, it } from "vitest";
import { findSection, SECTION_SEGMENTS, SECTIONS, sectionPath } from "../sections";

describe("sections", () => {
  it("puts Today at the certification's own address and the others below it", () => {
    expect(sectionPath("demo-1", "today")).toBe("/app/demo-1");
    expect(sectionPath("demo-1", "study")).toBe("/app/demo-1/study");
  });

  it.each(SECTIONS)("finds %s from its segment", section => {
    expect(findSection(SECTION_SEGMENTS[section])).toBe(section);
  });

  it("finds Today when there is no segment, and nothing for an unknown one", () => {
    expect(findSection()).toBe("today");
    expect(findSection("unknown")).toBeUndefined();
  });
});
