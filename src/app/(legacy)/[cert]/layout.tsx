import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { certifications, getCertificationMeta } from "@/certifications/registry";
import { CertProvider } from "@/state/cert-context";
import { ProgressProvider } from "@/state/progress-context";
import { SessionProvider } from "@/state/session-context";

type Params = Promise<{ cert: string }>;

/* only registered certifications exist; anything else is a 404 */
export const dynamicParams = false;
export const generateStaticParams = () => certifications.map(c => ({ cert: c.id }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const meta = getCertificationMeta((await params).cert);
  return meta ? { title: `${meta.code} · ${meta.name}` } : {};
}

export default async function CertLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Params;
}) {
  const { cert } = await params;
  if (!getCertificationMeta(cert)) notFound();
  return (
    <Suspense fallback={<div className="ep-loading">Loading question bank…</div>}>
      <CertProvider certId={cert}>
        <ProgressProvider>
          <SessionProvider>{children}</SessionProvider>
        </ProgressProvider>
      </CertProvider>
    </Suspense>
  );
}
