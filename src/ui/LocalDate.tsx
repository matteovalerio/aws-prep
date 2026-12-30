"use client";

import { type DateTimeFormatOptions, useFormatter } from "next-intl";
import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};
const browserTimeZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** A date in the user's time zone. The server does not know it and starts from UTC. */
export function LocalDate({
  date,
  dateStyle = "long",
  timeStyle,
}: { date: Date } & Pick<DateTimeFormatOptions, "dateStyle" | "timeStyle">) {
  const format = useFormatter();
  const timeZone = useSyncExternalStore(neverChanges, browserTimeZone, () => "UTC");
  return (
    <time dateTime={date.toISOString()}>
      {format.dateTime(date, { dateStyle, timeStyle, timeZone })}
    </time>
  );
}
