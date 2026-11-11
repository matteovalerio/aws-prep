import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useCertPath } from "@/state/cert-context";

/** Navigates back to the current certification's console. */
export function useGoHome(): () => void {
  const router = useRouter();
  const path = useCertPath();
  return useCallback(() => router.push(path()), [router, path]);
}
