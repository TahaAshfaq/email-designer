import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require";
import { importLocal, type ImportInput } from "@/lib/db/account";
import { withDb } from "@/lib/db/client";
import { DEFAULT_BRAND, normalizeBrand, normalizeDoc } from "@/lib/email/defaults";

const obj = z.record(z.string(), z.unknown());
const Body = z.object({
  profile: obj.nullish(),
  brand: obj.nullish(),
  project: z.object({ name: z.unknown().optional(), doc: obj }).nullish(),
});

const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/**
 * One-time copy of this browser's data into an empty account (D-020, D-026):
 * `{profile?, brand?, project?: {name, doc}}` → `{imported, projectId}`. Old browser data is
 * cleaned rather than rejected (too-long text is cut), so nobody loses their work over a detail.
 * The database refuses if the account already has anything.
 */
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid import." }, { status: 400 });
  const { profile: p, brand: b, project: pr } = parsed.data;

  const brand = b ? normalizeBrand(b) : null;
  const input: ImportInput = {
    profile: p
      ? {
          kind: p.kind === "company" || p.kind === "individual" ? p.kind : null,
          companyName: text(p.companyName, 200),
          website: text(p.website, 500),
          onboarded: p.onboarded === true,
        }
      : null,
    brand,
    project: pr ? { name: text(pr.name, 200) ?? "", doc: normalizeDoc(pr.doc, brand ?? DEFAULT_BRAND) } : null,
  };
  return withDb(req, async (db) => NextResponse.json(await importLocal(db, input)));
}
