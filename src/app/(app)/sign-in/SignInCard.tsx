import type { ReactNode } from "react";

export function SignInCard({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6 sm:p-8">
      {children}
    </section>
  );
}
