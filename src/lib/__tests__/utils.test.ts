import { describe, expect, it } from "vitest";
import { formatClock } from "../utils";

describe("formatClock", () => {
  it.each([
    [7800, "2:10:00"],
    [3909, "1:05:09"],
    [3599, "59:59"],
    [0, "00:00"],
  ])("writes %i seconds as %s", (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});
