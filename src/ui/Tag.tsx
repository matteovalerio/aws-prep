import type { ReactNode } from "react";

const TONES = {
  neutral: "bg-surface-muted text-ink-soft",
  accent: "bg-accent-soft text-on-accent-soft",
  success: "bg-success-soft text-on-success-soft",
  warning: "bg-warning-soft text-on-warning-soft",
};

export function Tag({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span className={`rounded-tag px-2.5 py-1 text-caption font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}
