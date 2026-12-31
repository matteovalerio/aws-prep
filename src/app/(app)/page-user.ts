import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signInPath } from "@/lib/sign-in-paths";
import { type CurrentUser, getPageUser } from "@/server/auth/current-user";

/** For the pages that need an account: the others go to sign in, then come back to `path`. */
export async function requirePageUser(path: string): Promise<CurrentUser> {
  const user = await getPageUser(await headers());
  return user ?? redirect(signInPath(path));
}
