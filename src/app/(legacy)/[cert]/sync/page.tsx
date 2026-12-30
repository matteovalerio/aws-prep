"use client";

import { Sync } from "@/components/Sync";
import { useGoHome } from "@/hooks/use-go-home";

export default function SyncPage() {
  return <Sync onHome={useGoHome()} />;
}
