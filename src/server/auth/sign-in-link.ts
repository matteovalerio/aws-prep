import "server-only";
import { APIError } from "better-auth/api";

export interface SignInLink {
  email: string;
  url: string;
}

/* No email service yet (issue #46): links are printed in the server log during
   development, or where EMAIL_DELIVERY=log asks for it. Whoever reads that log can
   sign in as anyone, so never set it in production. */
export async function sendSignInLink({ email, url }: SignInLink): Promise<void> {
  const { EMAIL_DELIVERY, NODE_ENV } = process.env;
  if (EMAIL_DELIVERY !== "log" && NODE_ENV !== "development") {
    throw new APIError("SERVICE_UNAVAILABLE", {
      code: "EMAIL_NOT_CONFIGURED",
      message: "This server cannot send emails",
    });
  }
  console.info(`Sign-in link for ${email}: ${url}`);
}
