import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/provider";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  await getAuthProvider().signOut(req, res);
  return res;
}
