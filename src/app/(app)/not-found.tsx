import { useTranslations } from "next-intl";
import { ButtonLink } from "@/ui/Button";

/** For an unknown certification. Addresses without a page show global-not-found.tsx. */
export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <main className="mx-auto flex max-w-form flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-title">{t("title")}</h1>
      <p className="text-ink-soft">{t("explanation")}</p>
      <ButtonLink href="/app">{t("openApp")}</ButtonLink>
    </main>
  );
}
