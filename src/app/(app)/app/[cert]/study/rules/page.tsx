import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getTasks } from "@/server/content/tasks";
import { getDatabase } from "@/server/db/client";
import { listRules } from "@/server/study/rules";
import { requireStudyAccess } from "../../../../study-access";
import { rulesPath } from "../../../sections";
import { RuleList } from "./RuleList";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("RulesPage");
  return { title: t("title") };
}

export default async function RulesPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const { user, info } = await requireStudyAccess(cert, rulesPath(cert));
  const t = await getTranslations("RulesPage");
  const db = getDatabase();
  return (
    <>
      <header>
        <h1 className="text-title">{t("title")}</h1>
        <p className="mt-1 text-ink-muted">{t("intro")}</p>
      </header>
      <RuleList
        certificationId={cert}
        allRules={await listRules(db, user.id, { certificationId: cert, search: "" })}
        domains={info.domains}
        tasks={await getTasks(db, cert, await getLocale())}
        ruleLocale={info.locale}
      />
    </>
  );
}
