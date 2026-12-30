"use client";

import { CramSheet } from "@/components/CramSheet";
import { useGoHome } from "@/hooks/use-go-home";

export default function CramPage() {
  return <CramSheet onHome={useGoHome()} />;
}
