import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require";
import { getAccount } from "@/lib/db/account";
import { withDb } from "@/lib/db/client";

/**
 * What the editor needs on load: `{available: true, profile, brand, latestProjectId, usage}`.
 * Tables not created yet → 200 `{available: false}`; no Supabase → 503 `{available: false}`.
 * Either way the browser keeps using localStorage.
 */
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  return withDb(
    req,
    async (db) => NextResponse.json({ available: true, ...(await getAccount(db, user.id)) }, { headers: { "cache-control": "no-store" } }),
    { onMissing: () => NextResponse.json({ available: false }, { headers: { "cache-control": "no-store" } }) },
  );
}
