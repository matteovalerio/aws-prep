import type { ReactNode } from "react";

/** A titled box; the title also names the section for screen readers. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6"
    >
      <h2 className="text-heading">{title}</h2>
      {children}
    </section>
  );
}
