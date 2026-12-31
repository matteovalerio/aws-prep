import type { ReactNode } from "react";
import { signInPath } from "@/lib/sign-in-paths";

/** For the texts shown when the access expires while a page is open: `t.rich(key, signInAgain)`.
    It opens another tab, so that what is on the page is not lost. */
export const signInAgain = {
  signIn: (chunks: ReactNode) => (
    <a href={signInPath()} target="_blank" rel="noreferrer">
      {chunks}
    </a>
  ),
};
