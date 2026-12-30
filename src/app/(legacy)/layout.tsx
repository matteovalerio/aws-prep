import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/archivo/500.css";
import "@fontsource/archivo/600.css";
import "@fontsource/archivo/800.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Exam readiness console", template: "%s · Exam readiness console" },
  description:
    "Scenario questions weighted like the real exam, timed mock exams, spaced repetition and a study plan.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="ep-root">
          <div className="ep-wrap">{children}</div>
        </div>
      </body>
    </html>
  );
}
