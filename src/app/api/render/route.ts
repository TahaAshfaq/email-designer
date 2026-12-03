import { NextResponse } from "next/server";
import { z } from "zod";
import { compileEmail } from "@/lib/email/compile";
import { normalizeDoc } from "@/lib/email/defaults";
import { Brand } from "@/lib/email/schema";


const Body = z.object({ doc: z.unknown(), brand: Brand, editable: z.boolean().default(false) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { brand, editable } = parsed.data;
  const doc = normalizeDoc(parsed.data.doc, brand);
  const result = await compileEmail(doc, brand, editable);
  return NextResponse.json(result);
}
