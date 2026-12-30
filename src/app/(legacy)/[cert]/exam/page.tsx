"use client";

import { ExamSetup } from "@/components/ExamSetup";
import { useGoHome } from "@/hooks/use-go-home";

export default function ExamSetupPage() {
  return <ExamSetup onHome={useGoHome()} />;
}
