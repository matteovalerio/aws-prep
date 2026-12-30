import { z } from "zod";
import { DAY_MS } from "@/lib/utils";

function isTimeZone(name: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

/** An IANA name such as "Europe/Rome". The browser knows its own. */
export const timeZoneName = z.string().min(1).max(64).refine(isTimeZone);

/** Turns an instant into the calendar day of that time zone, such as "2027-01-21". */
export function dayIn(timeZone: string): (instant: Date) => string {
  const format = new Intl.DateTimeFormat("en", {
    timeZone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return instant => {
    const parts = new Map(format.formatToParts(instant).map(p => [p.type, p.value]));
    return `${parts.get("year")}-${parts.get("month")}-${parts.get("day")}`;
  };
}

/** Calendar days from one day to another, whatever the clock changes in between. */
export const daysBetween = (from: string, to: string): number =>
  (Date.parse(to) - Date.parse(from)) / DAY_MS;
