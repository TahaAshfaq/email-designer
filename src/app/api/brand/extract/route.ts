import { NextResponse } from "next/server";
import { extractBrand } from "@/lib/web/brand";
import { fetchPublic, findLogo, siteName } from "@/lib/web/fetchPage";

/**
 * Read a website's branding (name, logo, light and dark colours, fonts) and map it to Emolu's
 * brand settings. See lib/web/brand.ts. Heuristic and free; the user confirms or edits it.
 */
export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get("url") ?? "").trim();
  if (!raw) return NextResponse.json({ error: "Add your website first." }, { status: 400 });
  let page: Awaited<ReturnType<typeof fetchPublic>>;
  try {
    page = await fetchPublic(raw);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
  const { url, text: html } = page;

  // Stylesheets: up to four (each fetch is checked like the page itself).
  const sheets = [...html.matchAll(/<link\b[^>]*rel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi)]
    .map((m) => m[0].match(/href=["']([^"']+)["']/i)?.[1])
    .filter((h): h is string => !!h)
    .map((h) => new URL(h.replace(/&amp;/g, "&"), url))
    .filter((u) => !/fonts\.googleapis\.com/.test(u.hostname))
    // Theme variants (high contrast, colour-blind, dimmed) last: the main stylesheet matters most.
    .sort((a, b) => Number(/high.?contrast|colorblind|tritanopia|protanopia|deuteranopia|dimmed|print/i.test(a.pathname)) - Number(/high.?contrast|colorblind|tritanopia|protanopia|deuteranopia|dimmed|print/i.test(b.pathname)))
    .slice(0, 6);
  const css: string[] = [];
  for (const s of sheets) {
    try { css.push((await fetchPublic(s.toString(), { timeoutMs: 4000, maxBytes: 900_000, accept: "text/css,*/*" })).text); } catch {}
  }
  const wantDebug = new URL(req.url).searchParams.get("debug") === "1";
  const b = extractBrand(html, css, { debug: wantDebug });
  // ?debug=1: what the site served (no page content), to tune the extractor.
  const debug = wantDebug
    ? { ...b.stats, sheets: sheets.map((s) => s.hostname + s.pathname.slice(0, 40)), cssBytes: css.map((c) => c.length), inlineStyles: (html.match(/<style/gi) ?? []).length, htmlBytes: html.length }
    : undefined;

  return NextResponse.json({
    name: siteName(html, url.hostname),
    website: `${url.protocol}//${url.hostname}`,
    logoUrl: findLogo(html, url),
    ...b,
    stats: undefined,
    debug,
  }, { headers: { "cache-control": "public, max-age=3600" } });
}
