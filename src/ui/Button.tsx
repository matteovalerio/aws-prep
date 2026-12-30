import Link from "next/link";
import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "border-transparent bg-accent text-on-accent hover:text-on-accent",
  secondary: "border-accent-line bg-surface text-link hover:text-link-hover",
  neutral: "border-line-strong bg-surface text-ink-soft hover:text-ink",
  danger: "border-warning-line-soft bg-surface text-on-warning-soft hover:text-on-warning-soft",
};

type Variant = keyof typeof VARIANTS;

const buttonClasses = (variant: Variant) =>
  `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border px-5 font-semibold no-underline disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${VARIANTS[variant]}`;

type ButtonProps = Omit<ComponentProps<"button">, "className"> & { variant?: Variant };

/** While it works, prefer `aria-disabled` to `disabled`, which drops the keyboard focus. */
export function Button({ variant = "primary", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant)} {...props} />;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & { variant?: Variant };

/** A link that looks like a button, for actions that open another page. */
export function ButtonLink({ variant = "primary", ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant)} {...props} />;
}
