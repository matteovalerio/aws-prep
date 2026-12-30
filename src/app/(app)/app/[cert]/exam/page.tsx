import { SectionPlaceholder, sectionMetadata } from "../../SectionPlaceholder";

export const generateMetadata = () => sectionMetadata("exam");

export default async function ExamPage({ params }: { params: Promise<{ cert: string }> }) {
  const { cert } = await params;
  return <SectionPlaceholder section="exam" oldPath={`/${cert}/exam`} />;
}
