"use client";

import type { ReactNode } from "react";
import { Button } from "@/ui/Button";

export function ConfirmButton({ children }: { children: ReactNode }) {
  return (
    <Button
      type="submit"
      onClick={event => {
        // The second click of a double click would find the link already used.
        if (event.detail > 1) event.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
