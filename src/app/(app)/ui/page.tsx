import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Button, ButtonLink } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { TextField } from "@/ui/Field";
import { LanguageSelect } from "@/ui/LanguageSelect";
import { Tag } from "@/ui/Tag";
import { ThemeSelect } from "@/ui/ThemeSelect";
import { DialogSample } from "./DialogSample";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("UiPage");
  return { title: t("title"), robots: { index: false } };
}

const SWATCHES = [
  { name: "page", className: "bg-page" },
  { name: "surface", className: "bg-surface" },
  { name: "accent", className: "bg-accent" },
  { name: "success", className: "bg-success" },
  { name: "warning", className: "bg-warning" },
  { name: "chart1", className: "bg-chart-1" },
  { name: "chart2", className: "bg-chart-2" },
  { name: "chart3", className: "bg-chart-3" },
  { name: "chart4", className: "bg-chart-4" },
  { name: "chartRest", className: "bg-chart-rest" },
] as const;

/** Reference page for who builds the new screens: every shared element in the current theme. */
export default function UiPage() {
  const t = useTranslations("UiPage");
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-6 pt-8 pb-16">
      <header>
        <h1 className="text-title">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">{t("intro")}</p>
      </header>

      <Card title={t("preferences")}>
        <div className="flex max-w-form flex-col gap-4">
          <ThemeSelect />
          <LanguageSelect />
        </div>
      </Card>

      <Card title={t("buttons.title")}>
        <div className="flex flex-wrap gap-3">
          <Button>{t("buttons.primary")}</Button>
          <Button variant="secondary">{t("buttons.secondary")}</Button>
          <Button variant="neutral">{t("buttons.neutral")}</Button>
          <Button variant="danger">{t("buttons.danger")}</Button>
          <Button disabled>{t("buttons.disabled")}</Button>
          <ButtonLink href="#campi" variant="secondary">
            {t("buttons.link")}
          </ButtonLink>
        </div>
      </Card>

      <Card title={t("tags.title")}>
        <div className="flex flex-wrap gap-3">
          <Tag>{t("tags.neutral")}</Tag>
          <Tag tone="accent">{t("tags.accent")}</Tag>
          <Tag tone="success">{t("tags.success")}</Tag>
          <Tag tone="warning">{t("tags.warning")}</Tag>
        </div>
      </Card>

      <Card title={t("fields.title")}>
        <div id="campi" className="max-w-form">
          <TextField
            label={t("fields.email")}
            type="email"
            placeholder={t("fields.emailPlaceholder")}
          />
        </div>
      </Card>

      <Card title={t("dialog.title")}>
        <DialogSample />
      </Card>

      <Card title={t("texts.title")}>
        <p className="font-display text-figure font-semibold">
          62<span className="text-heading text-ink-muted">/100</span>
        </p>
        <p>{t.rich("texts.body", { link: chunks => <a href="#campi">{chunks}</a> })}</p>
        <p className="text-small text-ink-soft">{t("texts.small")}</p>
        <p className="text-caption text-ink-muted">{t("texts.caption")}</p>
      </Card>

      <Card title={t("formats.title")}>
        <p>{t("formats.examDate", { date: new Date("2027-01-21") })}</p>
        <p>{t("formats.passMark", { share: 0.72 })}</p>
        <p>{t("formats.questions", { count: 12500 })}</p>
      </Card>

      <Card title={t("colors.title")}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {SWATCHES.map(({ name, className }) => (
            <li key={name} className="text-small text-ink-soft">
              <span className={`mb-1 block h-12 rounded-nav border border-line ${className}`} />
              {t(`colors.${name}`)}
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
