import type { ReactNode } from "react";

/** Top bar shared by every screen below the console: back button, status, right-hand slot. */
export function RunBar({
  onBack,
  backLabel = "← Exit",
  children,
  right,
}: {
  onBack: () => void;
  backLabel?: string;
  children?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="ep-runbar">
      <button className="ep-ghost ep-mono" onClick={onBack}>
        {backLabel}
      </button>
      <div className="ep-runbar-mid ep-mono">{children}</div>
      {right ?? <span />}
    </div>
  );
}
