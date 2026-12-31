/* The addresses of the sign-in screens. They carry the page to open afterwards. */

/** Opens Today for the certification in use. */
const HOME = "/app";

/** An address inside the app. Anyone can write this parameter: it must not lead to another site. */
const LOCAL_PATH = /^(?!.*\/\/)\/[\w\-./]*(?:\?[\w\-.=&%]*)?$/;

/** The page to open after signing in, from the parameter that asks for it. */
export const readNext = (parameter: unknown): string =>
  typeof parameter === "string" && LOCAL_PATH.test(parameter) ? parameter : HOME;

export const signInPath = (next = HOME): string =>
  next === HOME ? "/sign-in" : `/sign-in?${new URLSearchParams({ next })}`;

export const confirmPath = (token: string, next: string): string =>
  `/sign-in/confirm?${new URLSearchParams({ token, next })}`;
