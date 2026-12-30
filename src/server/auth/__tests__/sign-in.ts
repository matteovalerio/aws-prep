import { type Auth, createAuth } from "../auth";
import type { Database } from "../../db/types";

export const ORIGIN = "http://localhost:3000";

/** An app whose sign-in emails end up in `outbox`, as the links they contain. */
export function createTestAuth(database: Database) {
  const outbox: string[] = [];
  const auth = createAuth({
    database,
    baseURL: ORIGIN,
    secret: "a-secret-used-only-by-the-tests-0123456789",
    sendSignInLink: async ({ url }) => {
      outbox.push(url);
    },
  });
  return { auth, outbox };
}

export const requestLink = (auth: Auth, email: string, extra: object = {}) =>
  auth.handler(
    new Request(`${ORIGIN}/api/auth/sign-in/magic-link`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify({ email, callbackURL: "/", ...extra }),
    }),
  );

export const openLink = (auth: Auth, url: string) => auth.handler(new Request(url));

/** The headers a browser sends after the server answered with `response`. */
export function browserHeaders(response: Response): Headers {
  const cookies = response.headers.getSetCookie().map(cookie => cookie.split(";")[0]);
  return new Headers({ cookie: cookies.join("; "), origin: ORIGIN });
}

/** Signs in on a new device and returns the headers it sends from then on. */
export async function signIn(
  { auth, outbox }: ReturnType<typeof createTestAuth>,
  email: string,
): Promise<Headers> {
  await requestLink(auth, email);
  return browserHeaders(await openLink(auth, outbox.at(-1)!));
}
