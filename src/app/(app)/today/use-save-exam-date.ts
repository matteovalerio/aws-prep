import { useState } from "react";
import { isSignedOut, saveExamDate } from "../study-api";

export function useSaveExamDate(certificationId: string, onSaved: () => void) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<"failed" | "signedOut" | null>(null);

  const save = async (day: string | null) => {
    if (saving) return;
    setSaving(true);
    setProblem(null);
    try {
      await saveExamDate(certificationId, day);
      onSaved();
    } catch (error) {
      setProblem(isSignedOut(error) ? "signedOut" : "failed");
    }
    setSaving(false);
  };
  return { save, saving, problem };
}
