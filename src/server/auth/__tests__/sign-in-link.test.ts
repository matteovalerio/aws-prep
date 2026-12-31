import { createTranslator } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "@/i18n/messages/it.json";
import { sendSignInLink } from "../sign-in-link";

vi.mock("next-intl/server", () => ({
  getTranslations: async () =>
    createTranslator({ locale: "it", messages, namespace: "SignInEmail" }),
}));

const EMAIL = "ada@example.com";
const link = {
  email: EMAIL,
  url: `https://app.example/api/auth/magic-link/verify?token=abc&callbackURL=${encodeURIComponent("/app/saa-c03")}`,
};
const CONFIRM_URL = "https://app.example/sign-in/confirm?token=abc&next=%2Fapp%2Fsaa-c03";

function useEmailService(answer: Response) {
  vi.stubEnv("RESEND_API_KEY", "a-key");
  vi.stubEnv("EMAIL_FROM", "App <login@app.example>");
  const request = vi.fn<typeof fetch>(async () => answer);
  vi.stubGlobal("fetch", request);
  return request;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sendSignInLink", () => {
  it("fails without a way to send emails, and leaves the link out of the log", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const log = vi.spyOn(console, "info");
    await expect(sendSignInLink(link)).rejects.toMatchObject({
      body: { code: "EMAIL_NOT_CONFIGURED" },
    });
    expect(log).not.toHaveBeenCalled();
  });

  it("prints the link where asked to", async () => {
    vi.stubEnv("EMAIL_DELIVERY", "log");
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendSignInLink(link);
    expect(log).toHaveBeenCalledWith(expect.stringContaining(CONFIRM_URL));
  });

  it("emails the page with the button, not the link that signs in", async () => {
    const request = useEmailService(Response.json({ id: "1" }));
    await sendSignInLink(link);

    const body: Record<string, string> = JSON.parse(String(request.mock.calls[0][1]?.body));
    expect(body).toMatchObject({ from: "App <login@app.example>", to: EMAIL });
    expect(body.text).toContain(CONFIRM_URL);
    expect(body.html).toContain(`href="${CONFIRM_URL.replace("&", "&amp;")}"`);
    expect(`${body.text}${body.html}`).not.toContain("/api/auth/");
  });

  it("fails when the service refuses, without writing the link in the log", async () => {
    useEmailService(new Response("daily quota exceeded", { status: 429 }));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(sendSignInLink(link)).rejects.toMatchObject({ body: { code: "EMAIL_NOT_SENT" } });
    expect(String(log.mock.calls)).toContain("daily quota exceeded");
    expect(String(log.mock.calls)).not.toContain("abc");
  });

  it("does not send people to another site after signing in", async () => {
    vi.stubEnv("EMAIL_DELIVERY", "log");
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendSignInLink({ ...link, url: link.url.replace("%2Fapp", "%2F%2Fevil.example") });
    expect(String(log.mock.calls)).not.toContain("evil.example");
  });
});
