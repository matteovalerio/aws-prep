import { useFormatter } from "next-intl";

/** A calendar day such as "2027-01-21", which is the same in every time zone. */
export function DayText({ day }: { day: string }) {
  const format = useFormatter();
  return (
    <time dateTime={day}>
      {format.dateTime(new Date(day), { dateStyle: "long", timeZone: "UTC" })}
    </time>
  );
}
