import { afterEach, describe, expect, it, vi } from "vitest";
import { SUPABASE_ENV } from "../../../test/fake-supabase";
import { getAuthProvider } from "./provider";
import { previewProvider } from "./preview";
import { supabaseProvider } from "./supabase/provider";

afterEach(() => vi.unstubAllEnvs());

describe("getAuthProvider", () => {
  it("uses the preview provider without Supabase env vars", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(getAuthProvider()).toBe(previewProvider);
  });

  it("uses the preview provider when only one of the two is set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_ENV.NEXT_PUBLIC_SUPABASE_URL);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(getAuthProvider()).toBe(previewProvider);
  });

  it("uses Supabase when both are set", () => {
    for (const [k, v] of Object.entries(SUPABASE_ENV)) vi.stubEnv(k, v);
    expect(getAuthProvider()).toBe(supabaseProvider);
  });
});
