import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require";
import { ProfileInput, saveProfile } from "@/lib/db/account";
import { withDb } from "@/lib/db/client";

/** Saves what onboarding learned: `{kind, companyName, website, onboarded}`. */
export async function PUT(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const parsed = ProfileInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile." }, { status: 400 });
  return withDb(req, async (db) => {
    await saveProfile(db, user.id, parsed.data);
    return NextResponse.json({ ok: true });
  });
}
