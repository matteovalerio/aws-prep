import { type ComponentProps, useId } from "react";

const LABEL = "text-small font-semibold";
const CONTROL =
  "min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-body text-ink placeholder:text-ink-muted";
const COMPACT_CONTROL =
  "min-h-11 max-w-full cursor-pointer rounded-nav border border-line-strong bg-surface px-1 text-small font-semibold text-ink sm:px-2";

type FieldProps<Tag extends "input" | "select"> = Omit<ComponentProps<Tag>, "className" | "id"> & {
  label: string;
};

export function TextField({ label, ...props }: FieldProps<"input">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input id={id} className={CONTROL} {...props} />
    </div>
  );
}

type SelectFieldProps = FieldProps<"select"> & {
  /** For toolbars: as wide as its options, with the label only for screen readers. */
  compact?: boolean;
};

export function SelectField({ label, compact = false, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={compact ? "sr-only" : LABEL}>
        {label}
      </label>
      <select id={id} className={compact ? COMPACT_CONTROL : CONTROL} {...props} />
    </div>
  );
}

type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "className" | "id"> & {
  label: string;
  hint: string;
};

export function TextAreaField({ label, hint, ...props }: TextAreaFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label} <span className="font-normal text-ink-muted">{hint}</span>
      </label>
      <textarea id={id} className={`${CONTROL} resize-y py-2.5`} {...props} />
    </div>
  );
}
