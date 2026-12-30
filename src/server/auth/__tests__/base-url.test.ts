import { describe, expect, it } from "vitest";
import { findBaseURL } from "../base-url";

describe("findBaseURL", () => {
  it("accepts only the addresses of the Vercel deployment", () => {
    expect(
      findBaseURL({ VERCEL_URL: "app-1a2b.vercel.app", VERCEL_BRANCH_URL: "app-git-x.vercel.app" }),
    ).toEqual({ allowedHosts: ["app-git-x.vercel.app", "app-1a2b.vercel.app"] });
  });

  it("prefers the address set by hand", () => {
    const env = { BETTER_AUTH_URL: "https://example.com", VERCEL_URL: "app-1a2b.vercel.app" };
    expect(findBaseURL(env)).toBe("https://example.com");
  });

  it("falls back to localhost, on any port", () => {
    expect(findBaseURL({})).toEqual({ allowedHosts: ["localhost:*"] });
  });
});
