import { afterEach, describe, expect, it, vi } from "vitest";
import { signedOutRedirect } from "./client";

afterEach(() => vi.unstubAllGlobals());

describe("signedOutRedirect", () => {
  it("sends a 401 to /signup?error=expired", () => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { replace } });
    expect(signedOutRedirect(new Response(null, { status: 401 }))).toBe(true);
    expect(replace).toHaveBeenCalledWith("/signup?error=expired");
  });

  it.each([200, 400, 403, 429, 500, 503])("leaves a %i alone", (status) => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { replace } });
    expect(signedOutRedirect(new Response(null, { status }))).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });
});
