import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";

export const generateMetadata = () => sectionMetadata("study");

export default async function StudyPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  return <SectionPlaceholder section="study" oldPath={`/${cert}/practice`} />;
}
