import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it("keeps same-site paths, with query and hash", () => {
    expect(safeNextPath("/app")).toBe("/app");
    expect(safeNextPath("/app?x=1#top")).toBe("/app?x=1#top");
  });

  it("falls back for missing values", () => {
    expect(safeNextPath(null)).toBe("/onboarding");
    expect(safeNextPath("")).toBe("/onboarding");
    expect(safeNextPath(undefined, "/app")).toBe("/app");
  });

  it.each([
    "https://evil.com",
    "http://evil.com/app",
    "//evil.com",
    "//evil.com/app",
    "/\\evil.com",
    "\\\\evil.com",
    "evil.com",
    "javascript:alert(1)",
    "/\tevil",
    "/\nevil",
  ])("rejects %j", (next) => {
    expect(safeNextPath(next)).toBe("/onboarding");
  });

  it("normalises dot segments without leaving the site", () => {
    expect(safeNextPath("/../../etc")).toBe("/etc");
  });
});
