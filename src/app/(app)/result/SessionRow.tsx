import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { SessionSummary } from "@/lib/study/results";
import { LocalDate } from "@/ui/LocalDate";
import { examPath, practicePath } from "../app/sections";

/** A completed session in a list, with the link to its result. */
export function SessionRow({
  certificationId,
  session: { id, kind, endedAt, percent },
  passMark,
  children,
}: {
  certificationId: string;
  session: SessionSummary;
  passMark: number;
  /** What the session was. */
  children: ReactNode;
}) {
  const t = useTranslations("SessionRow");
  const resultPath = kind === "exam" ? examPath : practicePath;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3">
      <span className="flex-[1_1_12rem]">
        <LocalDate date={endedAt} timeStyle="short" /> · {children}
      </span>
      {percent === null ? (
        <span className="text-ink-muted">{t("pending")}</span>
      ) : (
        <strong className={percent >= passMark ? "text-on-success-soft" : "text-on-warning-soft"}>
          {t("score", { share: percent / 100 })}
        </strong>
      )}
      <Link
        href={resultPath(certificationId, id)}
        className="inline-flex min-h-11 items-center font-semibold"
      >
        {t("open")}
        <span className="sr-only">
          {" "}
          <LocalDate date={endedAt} timeStyle="short" />
        </span>
      </Link>
    </li>
  );
}
