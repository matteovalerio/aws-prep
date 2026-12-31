import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Card } from "@/ui/Card";
import { flashcardsPath, rulesPath } from "../../sections";
import { ReviewMistakes } from "./ReviewMistakes";

export function MistakesCard({
  certificationId,
  count,
}: {
  certificationId: string;
  count: number;
}) {
  const t = useTranslations("StudyCards.mistakes");
  return (
    <Card title={t("title")}>
      <CardText count={t("count", { count })}>{count > 0 ? t("text") : t("none")}</CardText>
      {count > 0 && <ReviewMistakes certificationId={certificationId} />}
    </Card>
  );
}

export function FlashcardsCard({ certificationId, due }: { certificationId: string; due: number }) {
  const t = useTranslations("StudyCards.flashcards");
  return (
    <Card title={t("title")}>
      <CardText count={t("count", { count: due })}>{t("text")}</CardText>
      <CardLink href={flashcardsPath(certificationId)}>{t("open")}</CardLink>
    </Card>
  );
}

export function RulesCard({ certificationId }: { certificationId: string }) {
  const t = useTranslations("StudyCards.rules");
  return (
    <Card title={t("title")}>
      <CardText>{t("text")}</CardText>
      <CardLink href={rulesPath(certificationId)}>{t("open")}</CardLink>
    </Card>
  );
}

function CardText({ count, children }: { count?: string; children: ReactNode }) {
  return (
    <p className="text-compact text-ink-muted">
      {count && <strong className="block font-semibold text-ink">{count}</strong>}
      {children}
    </p>
  );
}

function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center self-start font-semibold">
      {children}
    </Link>
  );
}
