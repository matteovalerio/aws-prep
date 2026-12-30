import type { BaseURLConfig } from "better-auth";

/* Sign-in links point to the address the request came from, as long as it is one of
   ours: a forged Host header must not send the token elsewhere. Vercel gives every
   preview its own addresses, listed in these variables. */
const VERCEL_HOSTS = ["VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_BRANCH_URL", "VERCEL_URL"];

export function findBaseURL(env: Record<string, string | undefined>): BaseURLConfig {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
  const vercelHosts = VERCEL_HOSTS.flatMap(name => env[name] ?? []);
  return { allowedHosts: vercelHosts.length > 0 ? vercelHosts : ["localhost:*"] };
}
