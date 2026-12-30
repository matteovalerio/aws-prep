export interface LegendItem {
  label: string;
  /** Background of the marks it explains. */
  color: string;
}

export function ChartLegend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small text-ink-soft">
      {items.map(({ label, color }) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-2.5 rounded-xs ${color}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
