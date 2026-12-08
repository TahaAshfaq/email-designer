import { NextResponse } from "next/server";
import { z } from "zod";
import { compileEmail } from "@/lib/email/compile";
import { normalizeBrand, normalizeDoc } from "@/lib/email/defaults";


const Body = z.object({ doc: z.unknown(), brand: z.unknown(), editable: z.boolean().default(false), dark: z.boolean().default(false) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { editable, dark } = parsed.data;
  const brand = normalizeBrand(parsed.data.brand);
  const doc = normalizeDoc(parsed.data.doc, brand);
  const result = await compileEmail(doc, brand, editable, dark);
  return NextResponse.json(result);
}
