import { type ComponentProps, useId } from "react";

const LABEL = "text-small font-semibold";
const CONTROL =
  "min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-body text-ink placeholder:text-ink-muted";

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

export function SelectField({ label, ...props }: FieldProps<"select">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <select id={id} className={CONTROL} {...props} />
    </div>
  );
}
