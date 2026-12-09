import { NextResponse } from "next/server";
import { compileEmail } from "@/lib/email/compile";
import { applyStyle, StyleKey } from "@/lib/email/styles";
import { TEMPLATES } from "@/lib/email/templates";
import { DEMO_BRANDS, SHOWCASE_STYLES } from "@/lib/landing/showcase";

/** A finished email for the landing page (template × style × demo brand). Cached: inputs are fixed. */
async function renderShowcase(t: string, s: StyleKey, b: string): Promise<string> {
  "use cache";
  const brand = DEMO_BRANDS[b]!;
  const tpl = TEMPLATES.find((x) => x.id === t)!;
  const doc = applyStyle(tpl.build(brand), s);
  const { html } = await compileEmail(doc, brand, false, false);
  // Showcase frames are decorative: no scrollbars, links don't navigate.
  return html.replace("</head>", "<style>html,body{overflow:hidden!important}a{pointer-events:none}</style></head>");
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const t = q.get("t") ?? "launch";
  const s = (q.get("s") ?? "minimal") as StyleKey;
  const b = q.get("b") ?? "northwind";
  if (!TEMPLATES.some((x) => x.id === t) || !SHOWCASE_STYLES.includes(s) || !(b in DEMO_BRANDS)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const html = await renderShowcase(t, s, b);
  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=86400" },
  });
}
