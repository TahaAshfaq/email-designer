import "server-only";
import { previewProvider } from "./preview";
import { supabaseConfigured } from "./supabase/env";
import { supabaseProvider } from "./supabase/provider";
import type { AuthProvider } from "./types";

/**
 * Supabase when its env vars are set; otherwise the existing cookie session (preview sign-in, or
 * the old custom Google flow). Decided per call, so tests can switch with env stubs.
 */
export function getAuthProvider(): AuthProvider {
  return supabaseConfigured() ? supabaseProvider : previewProvider;
}
