"use client";

import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

/** A question that covers the page. It is open as long as it is rendered. Esc closes it. */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // A layout effect closes it before it leaves the page, so the focus goes back where it was.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      className="mx-auto mt-24 w-[calc(100%-2rem)] max-w-form rounded-card bg-surface p-7 text-ink shadow-dialog backdrop:bg-scrim"
    >
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="text-title-sm">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
