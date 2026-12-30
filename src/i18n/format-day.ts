import { DAY_MS } from "@/lib/utils";

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "today", "tomorrow" or "in 3 days", by the calendar of this device. */
export function formatDay(locale: string, date: Date, now = new Date()): string {
  // Rounded, because a day with a clock change is not 24 hours long.
  const days = Math.round((startOfDay(date) - startOfDay(now)) / DAY_MS);
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(days, "day");
}
