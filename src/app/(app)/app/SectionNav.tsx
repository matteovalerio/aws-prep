"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { SECTIONS, sectionPath } from "./sections";
import { useCurrentPage } from "./use-current-page";

export function HomeLink() {
  const { certificationId } = useCurrentPage();
  return (
    <Link
      href={sectionPath(certificationId, "today")}
      className="inline-flex min-h-11 items-center font-display text-heading font-bold text-ink no-underline hover:text-ink"
    >
      CertPrep
    </Link>
  );
}

export function SectionNav() {
  const t = useTranslations("SectionNav");
  const tSections = useTranslations("Sections");
  const { certificationId, section: current } = useCurrentPage();
  return (
    <nav aria-label={t("label")}>
      <ul className="flex flex-wrap justify-between gap-1 sm:justify-start">
        {SECTIONS.map(section => (
          <li key={section}>
            <Link
              href={sectionPath(certificationId, section)}
              aria-current={section === current ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-nav px-1.5 text-caption font-medium text-ink-soft no-underline hover:bg-surface-muted hover:text-ink aria-[current=page]:bg-accent-soft aria-[current=page]:font-semibold aria-[current=page]:text-on-accent-soft sm:px-3.5 sm:text-body"
            >
              {tSections(section)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
