import { afterEach, describe, expect, it, vi } from "vitest";
import { sendSignInLink } from "../sign-in-link";

const link = { email: "ada@example.com", url: "http://localhost:3000/link" };

afterEach(() => {
  vi.unstubAllEnvs();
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
    expect(log).toHaveBeenCalledWith(expect.stringContaining(link.url));
  });
});
