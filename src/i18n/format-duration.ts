import type { useFormatter } from "next-intl";

type Formatter = Pick<ReturnType<typeof useFormatter>, "number" | "list">;

/** "1 hour and 24 minutes", in the language of the formatter. At least one minute. */
export function formatDuration(format: Formatter, seconds: number): string {
  const total = Math.max(1, Math.ceil(seconds / 60));
  const parts = [
    { value: Math.floor(total / 60), unit: "hour" },
    { value: total % 60, unit: "minute" },
  ];
  return format.list(
    parts
      .filter(({ value }) => value > 0)
      .map(({ value, unit }) => format.number(value, { style: "unit", unit, unitDisplay: "long" })),
  );
}
