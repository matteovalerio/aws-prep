import Link from "next/link";

export default function NotFound() {
  return (
    <div className="ep-card">
      <div className="ep-eyebrow">404</div>
      <p className="ep-sub">That page or certification does not exist.</p>
      <div className="ep-actions">
        <Link className="ep-btn" href="/">
          All certifications
        </Link>
      </div>
    </div>
  );
}
