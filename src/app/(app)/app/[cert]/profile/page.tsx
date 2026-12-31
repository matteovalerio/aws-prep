import { getTranslations } from "next-intl/server";
import { Card } from "@/ui/Card";
import { ThemeSelect } from "@/ui/ThemeSelect";
import { requirePageUser } from "../../../page-user";
import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";
import { sectionPath } from "../../sections";
import { SignOut } from "./SignOut";

export const generateMetadata = () => sectionMetadata("profile");

export default async function ProfilePage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  const { email } = await requirePageUser(sectionPath(cert, "profile"));
  const t = await getTranslations("ProfilePage");
  return (
    <SectionPlaceholder section="profile" oldPath={`/${cert}/sync`}>
      <Card title={t("account")}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="wrap-anywhere font-semibold">{email}</p>
            <p className="text-small text-ink-muted">{t("saved")}</p>
          </div>
          <SignOut />
        </div>
      </Card>
      <Card title={t("appearance")}>
        <div className="max-w-form">
          <ThemeSelect />
        </div>
      </Card>
    </SectionPlaceholder>
  );
}
