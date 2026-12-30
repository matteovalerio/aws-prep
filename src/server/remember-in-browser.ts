import "server-only";
import { cookies } from "next/headers";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * Keeps a choice for who has no account. A page cannot call it: only endpoints and Server
 * Actions can set cookies.
 */
export async function rememberInBrowser(cookieName: string, value: string): Promise<void> {
  (await cookies()).set(cookieName, value, {
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
  });
}
