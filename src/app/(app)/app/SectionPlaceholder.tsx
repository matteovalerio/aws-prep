import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import type { Section } from "./sections";

export async function sectionMetadata(section: Section): Promise<Metadata> {
  const t = await getTranslations("Sections");
  return { title: t(section) };
}

/** Stands in for a section's screen until its issue is done: sends to the old interface. */
export function SectionPlaceholder({
  section,
  oldPath,
  children,
}: {
  section: Extract<Section, "today" | "profile">;
  oldPath: string;
  children?: ReactNode;
}) {
  const t = useTranslations("SectionPlaceholder");
  const tSections = useTranslations("Sections");
  return (
    <>
      <h1 className="text-title">{tSections(section)}</h1>
      {children}
      <Card title={t("title")}>
        <p className="text-ink-soft">{t(`purpose.${section}`)}</p>
        <p className="text-ink-soft">{t("useOld")}</p>
        <div>
          <ButtonLink href={oldPath}>{t("openOld")}</ButtonLink>
        </div>
      </Card>
    </>
  );
}
