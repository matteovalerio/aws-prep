import "server-only";
import { type BaseURLConfig, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { ROLES } from "@/lib/roles";
import { getDatabase } from "../db/client";
import * as schema from "../db/schema";
import type { Database } from "../db/types";
import { findBaseURL } from "./base-url";
import { type SignInLink, sendSignInLink } from "./sign-in-link";

const LINK_SECONDS = 15 * 60;

interface AuthConfig {
  database: Database;
  baseURL: BaseURLConfig;
  secret: string | undefined;
  sendSignInLink: (link: SignInLink) => Promise<void>;
}

export function createAuth({ database, baseURL, secret, sendSignInLink }: AuthConfig) {
  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(database, { provider: "pg", schema, transaction: true }),
    user: {
      additionalFields: {
        // `input: false` keeps it out of every request: nobody can make themselves an admin.
        role: { type: [...ROLES], required: true, defaultValue: "student", input: false },
      },
    },
    // Better Auth would otherwise skip the check, silently, when it runs in a test.
    advanced: { disableOriginCheck: false },
    // Serverless instances do not share memory.
    rateLimit: { storage: "database" },
    plugins: [
      magicLink({
        expiresIn: LINK_SECONDS,
        storeToken: "hashed",
        sendMagicLink: ({ email, url }) => sendSignInLink({ email, url }),
      }),
      // Must be last: it copies the cookies set by the others into the Next.js response.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

/** Created on first use, so the build needs neither a database nor the secret. */
export function getAuth(): Auth {
  return (auth ??= createAuth({
    database: getDatabase(),
    baseURL: findBaseURL(process.env),
    secret: process.env.BETTER_AUTH_SECRET,
    sendSignInLink,
  }));
}
