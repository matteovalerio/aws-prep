import "server-only";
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
export async function getCurrentUser(headers: Headers): Promise<CurrentUser | null> {
  const found = await getAuth().api.getSession({ headers });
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
