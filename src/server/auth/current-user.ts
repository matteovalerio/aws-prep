import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import type { Role } from "@/lib/roles";
import { ApiError } from "../api";
import { getAuth } from "./auth";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

/** Who sent the request, read from the database each time: a role change applies at once. */
export function getCurrentUser(headers: Headers): Promise<CurrentUser | null> {
  return findUser(headers, { disableRefresh: false });
}

/**
 * Same as `getCurrentUser`, for pages and layouts. They cannot set cookies, so renewing the
 * session there would leave the browser with the old expiry.
 */
export function getPageUser(headers: Headers): Promise<CurrentUser | null> {
  return findUser(headers, { disableRefresh: true });
}

async function findUser(
  headers: Headers,
  query: { disableRefresh: boolean },
): Promise<CurrentUser | null> {
  // Without a session cookie there is no need for the database, which may not be configured.
  if (!getSessionCookie(headers)) return null;
  const found = await getAuth().api.getSession({ headers, query });
  if (!found) return null;
  const { id, email, name, role } = found.user;
  return { id, email, name, role };
}

export async function requireUser(headers: Headers): Promise<CurrentUser> {
  const user = await getCurrentUser(headers);
  if (!user) throw new ApiError("unauthenticated");
  return user;
}

export async function requireAdmin(headers: Headers): Promise<CurrentUser> {
  const user = await requireUser(headers);
  if (user.role !== "admin") throw new ApiError("forbidden");
  return user;
}
