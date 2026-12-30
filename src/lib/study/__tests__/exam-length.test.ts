import { describe, expect, it } from "vitest";
import { examMinutes, examSize } from "../exam-length";

const format = { questions: 65, minutes: 130, mockLengths: [20, 40, 65] };

describe("examSize", () => {
  it.each([
    [20, "short"],
    [40, "medium"],
    [65, "full"],
  ])("calls %i questions %s", (questions, size) => {
    expect(examSize(questions, format)).toBe(size);
  });

  it("keeps the name of the length asked for when a domain lacked questions", () => {
    expect(examSize(18, format)).toBe("short");
    expect(examSize(63, format)).toBe("full");
  });

  it("does not depend on the order or the number of the lengths offered", () => {
    expect(examSize(20, { ...format, mockLengths: [65, 20] })).toBe("short");
    expect(examSize(65, { ...format, mockLengths: [65] })).toBe("full");
  });

  it("calls nothing full when no length offered is that of the real exam", () => {
    expect(examSize(40, { ...format, mockLengths: [20, 40] })).toBe("medium");
  });
});

describe("examMinutes", () => {
  it("gives each question the time it has in the real exam", () => {
    expect(examMinutes(20, format)).toBe(40);
    expect(examMinutes(10, { questions: 60, minutes: 95 })).toBe(16);
  });
});
