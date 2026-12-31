import { certifications } from "@/certifications/registry";
import { LanguageSelect } from "@/ui/LanguageSelect";
import { CertificationSelect } from "./CertificationSelect";
import { HomeLink, SectionNav } from "./SectionNav";

export function AppHeader() {
  const options = certifications.map(({ id, vendor, code }) => ({
    id,
    label: `${vendor} ${code}`,
  }));
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-2 sm:gap-x-6 px-4 py-3 sm:px-6">
        <HomeLink />
        {/* Below the selectors on narrow screens, so the header takes two rows and not three. */}
        <div className="order-last w-full lg:order-none lg:w-auto lg:flex-1">
          <SectionNav />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <CertificationSelect options={options} />
          <LanguageSelect compact />
        </div>
      </div>
    </header>
  );
}
