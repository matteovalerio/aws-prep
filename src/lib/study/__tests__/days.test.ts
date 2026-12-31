import { expect, it } from "vitest";
import { dayIn, daysBetween, timeZoneName } from "../days";

it("gives the calendar day of the time zone", () => {
  const instant = new Date("2026-12-31T23:30:00Z");
  expect(dayIn("Europe/Rome")(instant)).toBe("2027-01-01");
  expect(dayIn("America/New_York")(instant)).toBe("2026-12-31");
});

it("counts whole days across a clock change", () => {
  expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
  expect(daysBetween("2027-01-02", "2027-01-01")).toBe(-1);
});

it.each([
  ["Europe/Rome", true],
  ["UTC", true],
  ["Mars/Olympus", false],
  ["", false],
])("is %j a time zone? %s", (name, expected) => {
  expect(timeZoneName.safeParse(name).success).toBe(expected);
});
