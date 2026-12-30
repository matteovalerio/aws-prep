import { SectionPlaceholder, sectionMetadata } from "../SectionPlaceholder";

export const generateMetadata = () => sectionMetadata("today");

export default async function TodayPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  return <SectionPlaceholder section="today" oldPath={`/${cert}`} />;
}
