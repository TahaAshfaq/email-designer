import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require";
import { saveBrand } from "@/lib/db/account";
import { withDb } from "@/lib/db/client";
import { normalizeBrand } from "@/lib/email/defaults";

const Body = z.object({ brand: z.record(z.string(), z.unknown()) });

/** Saves the user's brand `{brand}`, cleaned by the same normaliser the editor uses. */
export async function PUT(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid brand." }, { status: 400 });
  const brand = normalizeBrand(parsed.data.brand);
  return withDb(req, async (db) => {
    await saveBrand(db, user.id, brand);
    return NextResponse.json({ ok: true, brand });
  });
}
