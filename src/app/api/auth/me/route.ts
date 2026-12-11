import { NextResponse } from "next/server";
import { SESSION_COOKIE, googleConfigured, readSession } from "@/lib/auth/session";

/** Who is signed in (or null), and whether Google sign-in is set up on this server. */
export async function GET(req: Request) {
  const token = req.headers.get("cookie")?.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`))?.[1];
  const user = await readSession(token);
  return NextResponse.json({ user, googleConfigured: googleConfigured() }, { headers: { "cache-control": "no-store" } });
}
