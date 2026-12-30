import { useTranslations } from "next-intl";
import { use } from "react";
import { Card } from "@/ui/Card";
import { ThemeSelect } from "@/ui/ThemeSelect";
import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";

export const generateMetadata = () => sectionMetadata("profile");

export default function ProfilePage({ params }: { params: Promise<{ cert: string }> }) {
  const t = useTranslations("ProfilePage");
  const { cert } = use(params);
  return (
    <SectionPlaceholder section="profile" oldPath={`/${cert}/sync`}>
      <Card title={t("appearance")}>
        <div className="max-w-form">
          <ThemeSelect />
        </div>
      </Card>
    </SectionPlaceholder>
  );
}
