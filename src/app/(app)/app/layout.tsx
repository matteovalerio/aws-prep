import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { AppHeader } from "./AppHeader";

/** Out of search engines until these pages replace the old ones (#15). */
export const metadata: Metadata = { robots: { index: false } };

/* The header is here and not under [cert], so changing certification does not rebuild it
   and the keyboard focus stays where it was. */
export default function SectionsLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("SectionsLayout");
  return (
    <>
      <a
        href="#content"
        className="sr-only rounded-nav bg-surface font-semibold focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:px-4 focus:py-3"
      >
        {t("skipToContent")}
      </a>
      <AppHeader />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex max-w-page flex-col gap-6 px-4 pt-8 pb-16 sm:px-6"
      >
        {children}
      </main>
    </>
  );
}
