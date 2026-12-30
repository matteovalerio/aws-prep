"use client";

import { StudyDeck } from "@/components/StudyDeck";
import { useGoHome } from "@/hooks/use-go-home";

export default function FlashcardsPage() {
  return <StudyDeck onHome={useGoHome()} />;
}
