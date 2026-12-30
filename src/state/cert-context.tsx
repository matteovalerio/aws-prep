"use client";

import { createContext, use, useCallback, useContext, type ReactNode } from "react";
import { loadCertification } from "@/certifications/registry";
import { buildBank, type Bank } from "@/lib/bank";

const BankContext = createContext<Bank | null>(null);

const banks = new Map<string, Promise<Bank>>();
const loadBank = (certId: string): Promise<Bank> => {
  let p = banks.get(certId);
  if (!p) {
    p = loadCertification(certId).then(buildBank);
    banks.set(certId, p);
  }
  return p;
};

/** Loads the certification package (suspending while it downloads) and exposes it to the subtree. */
export function CertProvider({ certId, children }: { certId: string; children: ReactNode }) {
  const bank = use(loadBank(certId));
  return <BankContext.Provider value={bank}>{children}</BankContext.Provider>;
}

export function useBank(): Bank {
  const bank = useContext(BankContext);
  if (!bank) throw new Error("useBank must be used inside <CertProvider>");
  return bank;
}

/** Builds a URL inside the current certification: path("/practice") -> "/saa-c03/practice". */
export function useCertPath(): (path?: string) => string {
  const { cert } = useBank();
  return useCallback((path = "") => `/${cert.id}${path}`, [cert.id]);
}
