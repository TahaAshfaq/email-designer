/**
 * Supabase settings. Both are public by design (the publishable key only allows what Row Level
 * Security allows). Without them the app keeps using the preview/cookie sign-in (D-006).
 */
export function supabaseEnv(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export const supabaseConfigured = () => supabaseEnv() !== null;
