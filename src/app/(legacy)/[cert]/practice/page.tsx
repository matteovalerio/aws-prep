"use client";

import { PracticeSetup } from "@/components/PracticeSetup";
import { useGoHome } from "@/hooks/use-go-home";

export default function PracticePage() {
  return <PracticeSetup onHome={useGoHome()} />;
}
