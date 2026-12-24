import { NextResponse } from "next/server";
import { FONTS } from "@/lib/email/fonts";
import { fetchPublic, findLogo, siteName } from "@/lib/web/fetchPage";
import { requireUser } from "@/lib/auth/require";

/**
 * Read a website's branding: its name, logo, colours (theme colour, brand-named CSS variables,
 * the most-used saturated colours) and fonts (Google Fonts links, font-family rules), mapped to
 * Emolu's brand settings. Heuristic and free; the user confirms or edits the result.
 */
type RGB = [number, number, number];
const hex = (c: RGB) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
function parseColor(s: string): RGB | null {
  s = s.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    const h = m[1]!.length === 3 ? m[1]!.split("").map((c) => c + c).join("") : m[1]!;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (m) return [+m[1]!, +m[2]!, +m[3]!];
  return null;
}
function hsl([r, g, b]: RGB) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
// Pure "neon" primaries (#FFFF00, #00FFFF…) are usually highlights or debug colours, not a brand.
const neon = ([r, g, b]: RGB) => [r, g, b].every((v) => v === 0 || v === 255);
const brandy = (c: RGB) => { const { s, l } = hsl(c); return !neon(c) && s > 0.35 && l > 0.18 && l < 0.82; };
const hueGap = (a: RGB, b: RGB) => { const d = Math.abs(hsl(a).h - hsl(b).h); return Math.min(d, 360 - d); };

export async function GET(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const raw = (new URL(req.url).searchParams.get("url") ?? "").trim();
  if (!raw) return NextResponse.json({ error: "Add your website first." }, { status: 400 });
  let page: Awaited<ReturnType<typeof fetchPublic>>;
  try {
    page = await fetchPublic(raw);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
  const { url, text: html } = page;

  // Styles: inline <style> blocks + up to three same-site stylesheets.
  let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  const sheets = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)]
    .map((m) => m[0].match(/href=["']([^"']+)["']/i)?.[1])
    .filter((h): h is string => !!h)
    .map((h) => new URL(h.replace(/&amp;/g, "&"), url))
    .filter((u) => !/fonts\.googleapis\.com/.test(u.hostname))
    .slice(0, 4);
  for (const s of sheets) {
    try { css += "\n" + (await fetchPublic(s.toString(), { timeoutMs: 4000, maxBytes: 600_000, accept: "text/css,*/*" })).text; } catch {}
  }
  const inline = [...html.matchAll(/style=["']([^"']+)["']/gi)].map((m) => m[1]).join(";");
  const all = css + ";" + inline;

  // Colours
  const theme = parseColor(html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i)?.[1] ?? "");
  const named = [...all.matchAll(/--[\w-]*(?:primary|brand|accent|main)[\w-]*\s*:\s*(#[0-9a-f]{3,6}\b|rgba?\([^)]+\))/gi)].map((m) => parseColor(m[1]!)).filter((c): c is RGB => !!c && brandy(c));
  const counts = new Map<string, { c: RGB; n: number }>();
  for (const m of all.matchAll(/([\w-]+)\s*:\s*[^;{}]*?(#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\(\s*\d+[,\s]+\d+[,\s]+\d+[^)]*\))/gi)) {
    const c = parseColor(m[2]!);
    if (!c) continue;
    // Colours that fill things (buttons, bands, borders) say more about a brand than text colours.
    const w = /background|fill|border|outline|--/i.test(m[1]!) ? 3 : 1;
    const k = hex(c);
    counts.set(k, { c, n: (counts.get(k)?.n ?? 0) + w });
  }
  const ranked = [...counts.values()].sort((a, b) => b.n - a.n);
  const saturated = ranked.filter((x) => brandy(x.c)).map((x) => x.c);
  const candidates = [...(theme && brandy(theme) ? [theme] : []), ...named, ...saturated];
  const picks: RGB[] = [];
  for (const c of candidates) if (picks.every((p) => hueGap(p, c) > 28)) picks.push(c);
  const darks = ranked.filter((x) => hsl(x.c).l < 0.25 && hsl(x.c).s < 0.5).map((x) => x.c);
  const lights = ranked.filter((x) => { const { l, s } = hsl(x.c); return l > 0.93 && l < 0.995 && s < 0.6; }).map((x) => x.c);

  // Fonts: Google Fonts links first, then font-family rules; matched to Emolu's font list.
  const famNames = [
    ...[...html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'>]+)/gi)].flatMap((m) => [...m[1]!.matchAll(/family=([^:&]+)/g)].map((f) => decodeURIComponent(f[1]!.replace(/\+/g, " ")))),
    ...[...all.matchAll(/font-family\s*:\s*([^;}]+)/gi)].flatMap((m) => m[1]!.split(",").map((f) => f.trim().replace(/^["']|["']$/g, ""))),
  ];
  const fontIds: string[] = [];
  for (const f of famNames) {
    const hit = FONTS.find((x) => x.name.toLowerCase() === f.toLowerCase());
    if (hit && !fontIds.includes(hit.id)) fontIds.push(hit.id);
  }

  // Gradients (additive: doesn't change the colour picks above). A repeated background gradient of
  // brand colours, or one in a brand-named variable, becomes the brand gradient.
  const gradCounts = new Map<string, { angle: number; stops: string[]; n: number }>();
  for (const m of all.matchAll(/(background(?:-image)?|--[\w-]*(?:gradient|brand|primary|accent)[\w-]*)\s*:\s*[^;{}]*?linear-gradient\(((?:[^()]|\([^()]*\))*)\)/gi)) {
    const args = m[2]!.split(/,(?![^(]*\))/).map((a) => a.trim());
    let angle = 180;
    const dir = args[0]!;
    if (/^-?[\d.]+deg$/.test(dir)) { angle = parseFloat(dir); args.shift(); }
    else if (/^to\s/.test(dir)) {
      const map: Record<string, number> = { "to top": 0, "to right": 90, "to bottom": 180, "to left": 270, "to top right": 45, "to right top": 45, "to bottom right": 135, "to right bottom": 135, "to bottom left": 225, "to left bottom": 225, "to top left": 315, "to left top": 315 };
      angle = map[dir.replace(/\s+/g, " ")] ?? 180;
      args.shift();
    }
    const stops = args.map((a) => parseColor(a.replace(/\s+[\d.]+%?(\s+[\d.]+%?)?$/, ""))).filter((c): c is RGB => !!c);
    const brandStops = stops.filter(brandy);
    // At least two distinct brand colours (not a fade to white/transparent, not a shadow).
    if (brandStops.length < 2 || hueGap(brandStops[0]!, brandStops[brandStops.length - 1]!) < 18) continue;
    const picked = (brandStops.length > 3 ? [brandStops[0]!, brandStops[Math.floor(brandStops.length / 2)]!, brandStops[brandStops.length - 1]!] : brandStops).map(hex);
    const key = `${Math.round(angle)}|${picked.join(",")}`;
    const w = m[1]!.startsWith("--") ? 3 : 1;
    gradCounts.set(key, { angle: Math.round(angle), stops: picked, n: (gradCounts.get(key)?.n ?? 0) + w });
  }
  const bestGrad = [...gradCounts.values()].sort((a, b) => b.n - a.n)[0];
  const gradient = bestGrad && bestGrad.n >= 2 ? { angle: bestGrad.angle, stops: bestGrad.stops } : null;

  return NextResponse.json({
    name: siteName(html, url.hostname),
    website: `${url.protocol}//${url.hostname}`,
    logoUrl: findLogo(html, url),
    primaryColor: picks[0] ? hex(picks[0]) : null,
    secondaryColor: picks[1] ? hex(picks[1]) : null,
    accentColor: picks[2] ? hex(picks[2]) : null,
    gradient,
    inkColor: darks[0] ? hex(darks[0]) : null,
    canvasColor: lights[0] ? hex(lights[0]) : null,
    headingFont: fontIds[0] ?? null,
    bodyFont: fontIds[1] ?? fontIds[0] ?? null,
  }, { headers: { "cache-control": "public, max-age=3600" } });
}
