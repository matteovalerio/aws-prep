import type { Metadata } from "next";
import Link from "next/link";
import LegacyLayout, { metadata as legacyMetadata } from "./(legacy)/layout";

export const metadata: Metadata = legacyMetadata;

/** Next.js renders this file without any layout, so it brings its own. */
export default function GlobalNotFound() {
  return (
    <LegacyLayout>
      <div className="ep-card">
        <div className="ep-eyebrow">404</div>
        <p className="ep-sub">That page or certification does not exist.</p>
        <div className="ep-actions">
          <Link className="ep-btn" href="/">
            All certifications
          </Link>
        </div>
      </div>
    </LegacyLayout>
  );
}
