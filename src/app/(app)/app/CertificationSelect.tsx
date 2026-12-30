"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { startTransition, useOptimistic } from "react";
import { SelectField } from "@/ui/Field";
import { sectionPath } from "./sections";
import { useCurrentPage } from "./use-current-page";

/** Not a Server Action: React would hold the new page back until the save ends. */
function rememberCertification(certificationId: string) {
  return fetch("/api/active-certification", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ certificationId }),
    keepalive: true,
  });
}

/** Opens the same section of another certification. */
export function CertificationSelect({ options }: { options: { id: string; label: string }[] }) {
  const t = useTranslations("CertificationSelect");
  const router = useRouter();
  const { certificationId, section = "today" } = useCurrentPage();
  const [selected, setSelected] = useOptimistic(certificationId);

  const choose = (id: string) => {
    startTransition(() => {
      setSelected(id);
      router.push(sectionPath(id, section));
    });
    rememberCertification(id).catch(() => {
      /* The page opens anyway: only the next visit to /app starts from the previous choice. */
    });
  };

  return (
    <SelectField
      compact
      label={t("label")}
      value={selected}
      onChange={event => choose(event.target.value)}
    >
      {options.map(({ id, label }) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </SelectField>
  );
}
