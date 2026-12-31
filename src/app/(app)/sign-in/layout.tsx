import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LanguageSelect } from "@/ui/LanguageSelect";

/** The confirmation page has the sign-in token in its address: it must not reach other sites. */
export const metadata: Metadata = { robots: { index: false }, referrer: "same-origin" };

export default function SignInLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-form px-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 pt-6">
        <a
          href="/"
          className="inline-flex min-h-11 items-center font-display text-heading font-bold text-ink no-underline hover:text-ink"
        >
          CertPrep
        </a>
        <LanguageSelect compact />
      </header>
      <main className="pt-8 pb-16 sm:pt-12">{children}</main>
    </div>
  );
}
