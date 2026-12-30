import type { ReactNode } from "react";

/** One of a row of filters, of which one is on. */
export function FilterButton({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="min-h-11 cursor-pointer rounded-full border border-line-strong bg-surface px-3.5 text-small text-ink-soft aria-pressed:border-accent-line aria-pressed:bg-accent-soft aria-pressed:font-semibold aria-pressed:text-on-accent-soft"
    >
      {children}
    </button>
  );
}
