import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";

export const generateMetadata = () => sectionMetadata("progress");

export default async function ProgressPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  return <SectionPlaceholder section="progress" oldPath={`/${cert}`} />;
}
