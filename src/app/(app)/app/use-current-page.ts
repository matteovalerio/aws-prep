import { useParams, useSelectedLayoutSegments } from "next/navigation";
import { findSection } from "./sections";

/** The certification and section in the address. Only for components of the sections' layout. */
export function useCurrentPage() {
  const { cert } = useParams<{ cert: string }>();
  const [, segment] = useSelectedLayoutSegments();
  return { certificationId: cert, section: findSection(segment) };
}
