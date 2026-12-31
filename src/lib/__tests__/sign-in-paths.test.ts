import { describe, expect, it } from "vitest";
import { readNext, signInPath } from "../sign-in-paths";

describe("readNext", () => {
  it.each([
    "/app/saa-c03/study",
    "/app/saa-c03/exam/0b0e5c5e-1111-4222-8333-444455556666/run",
    "/app/saa-c03?tab=a%20b",
  ])("keeps %s", path => {
    expect(readNext(path)).toBe(path);
  });

  it.each([
    undefined,
    ["/app", "/app"],
    "",
    "app",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "/app\n",
    "javascript:alert(1)",
  ])("opens the app instead of %j", parameter => {
    expect(readNext(parameter)).toBe("/app");
  });
});

describe("signInPath", () => {
  it("remembers the page to go back to, unless it is where everyone lands", () => {
    const path = signInPath("/app/saa-c03/study");
    expect(new URL(path, "http://localhost").searchParams.get("next")).toBe("/app/saa-c03/study");
    expect(signInPath("/app")).toBe("/sign-in");
    expect(signInPath("/app", { linkFailed: true })).toBe("/sign-in?error=link");
  });
});
