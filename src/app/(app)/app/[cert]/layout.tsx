import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getCertificationMeta } from "@/certifications/registry";

export default async function CertificationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ cert: string }>;
}) {
  const { cert } = await params;
  if (!getCertificationMeta(cert)) notFound();
  return children;
}
