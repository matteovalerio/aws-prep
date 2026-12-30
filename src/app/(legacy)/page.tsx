import Link from "next/link";
import { certifications } from "@/certifications/registry";

/** Certification picker. Adding an entry to the registry adds a card here. */
export default function HomePage() {
  return (
    <>
      <header className="ep-head">
        <div>
          <div className="ep-eyebrow">Certification practice</div>
          <h1 className="ep-title">
            Exam readiness <span>console</span>
          </h1>
          <p className="ep-sub">
            Pick a certification. Progress is tracked separately for each one, in this browser.
          </p>
        </div>
      </header>
      <div className="ep-certlist">
        {certifications.map(c => (
          <Link key={c.id} href={`/${c.id}`} className="ep-mode">
            <div className="ep-eyebrow">
              {c.vendor} · {c.code}
            </div>
            <h3>{c.name}</h3>
            <p>Open the console →</p>
          </Link>
        ))}
      </div>
    </>
  );
}
