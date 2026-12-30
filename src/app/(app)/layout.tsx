import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import { applySavedThemeScript } from "@/ui/theme";
import "./app.css";

export const metadata: Metadata = {
  title: { default: "CertPrep", template: "%s · CertPrep" },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    // The script sets data-theme before React starts, so the server's HTML differs on purpose.
    <html lang="it" suppressHydrationWarning>
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: constant script, no user data
          // biome-ignore lint/style/useNamingConvention: name set by React
          dangerouslySetInnerHTML={{ __html: applySavedThemeScript }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
