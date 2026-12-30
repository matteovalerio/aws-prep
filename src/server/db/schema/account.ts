import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { THEMES } from "@/lib/preferences";
import { ROLES } from "@/lib/roles";
import { certification } from "./content";

/* `user`, `session`, `account`, `verification` and `rateLimit` are read and written by
   Better Auth, which looks tables and columns up by their TypeScript names. */

const instant = (name: string) => timestamp(name, { withTimezone: true });

const createdAndUpdated = {
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    /** Empty for who signed in with an email link and never gave a name. */
    name: text("name").notNull(),
    /** Always lowercase. */
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    /** Changed only by hand in the database: no endpoint accepts it. */
    role: text("role", { enum: ROLES }).notNull().default("student"),
    ...createdAndUpdated,
  },
  t => [check("user_role", sql`${t.role} in ('student', 'admin')`)],
);

/** A signed-in browser. */
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: instant("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...createdAndUpdated,
  },
  t => [index("session_user").on(t.userId)],
);

/** An external sign-in, such as Google. Email links do not add a row here. */
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: instant("access_token_expires_at"),
    refreshTokenExpiresAt: instant("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    ...createdAndUpdated,
  },
  t => [
    index("account_user").on(t.userId),
    uniqueIndex("account_provider_account").on(t.providerId, t.accountId),
  ],
);

/** Sign-in links not used yet. Only the hash of the link's token is kept. */
export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: instant("expires_at").notNull(),
    ...createdAndUpdated,
  },
  t => [index("verification_identifier").on(t.identifier)],
);

/** Recent requests to the sign-in endpoints, by IP address and path. */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  /** Milliseconds since 1970. */
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/** Settings that follow the user on every device. No row means every default. */
export const userPreference = pgTable(
  "user_preference",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Interface language, as a BCP 47 tag. Null follows the browser. */
    locale: text("locale"),
    theme: text("theme", { enum: THEMES }).notNull().default("system"),
    activeCertificationId: text("active_certification_id").references(() => certification.id, {
      onDelete: "set null",
    }),
  },
  t => [check("user_preference_theme", sql`${t.theme} in ('system', 'light', 'dark')`)],
);

export const userExamDate = pgTable(
  "user_exam_date",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    certificationId: text("certification_id")
      .notNull()
      .references(() => certification.id, { onDelete: "cascade" }),
    examDate: date("exam_date", { mode: "string" }).notNull(),
    /** When the learner chose this date: the study plan starts here. */
    setAt: instant("set_at").notNull().defaultNow(),
  },
  t => [primaryKey({ columns: [t.userId, t.certificationId] })],
);
