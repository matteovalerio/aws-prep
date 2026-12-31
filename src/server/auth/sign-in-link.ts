import "server-only";
import { APIError } from "better-auth/api";
import { getTranslations } from "next-intl/server";
import { confirmPath, readNext } from "@/lib/sign-in-paths";
import { canSendEmail, sendEmail } from "../email";
import { signInEmail } from "./sign-in-email";

export interface SignInLink {
  email: string;
  /** Signs in whoever opens it, once. */
  url: string;
}

/* Without an email service, links are printed in the server log during development, or
   where EMAIL_DELIVERY=log asks for it. Whoever reads that log can sign in as anyone, so
   never set it in production. */
export async function sendSignInLink({ email, url }: SignInLink): Promise<void> {
  const link = confirmationLink(url);
  const { EMAIL_DELIVERY, NODE_ENV } = process.env;
  if (EMAIL_DELIVERY === "log" || (NODE_ENV === "development" && !canSendEmail())) {
    console.info(`Sign-in link for ${email}: ${link}`);
    return;
  }
  if (!canSendEmail()) {
    throw new APIError("SERVICE_UNAVAILABLE", {
      code: "EMAIL_NOT_CONFIGURED",
      message: "This server cannot send emails",
    });
  }
  const content = signInEmail(await getTranslations("SignInEmail"), link);
  try {
    await sendEmail({ to: email, ...content });
  } catch (error) {
    console.error("Sign-in email not sent:", error);
    throw new APIError("SERVICE_UNAVAILABLE", {
      code: "EMAIL_NOT_SENT",
      message: "The email could not be sent",
    });
  }
}

/**
 * The page with the button that opens `url`. Some email programs open every link to check
 * it, which would use up one that signs in directly.
 */
function confirmationLink(url: string): string {
  const { origin, searchParams } = new URL(url);
  const next = readNext(searchParams.get("callbackURL"));
  return origin + confirmPath(searchParams.get("token") ?? "", next);
}
