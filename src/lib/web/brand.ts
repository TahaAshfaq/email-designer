/**
 * Brand extraction from a website's HTML and CSS. Pure (no network) so it can be tested on
 * sample pages. It reads what the page actually uses: body background and text, buttons,
 * headings, brand-named CSS variables (resolved, for light and dark separately) and the
 * theme-color metas, then maps them onto Emolu's brand settings.
 */
import { FONTS } from "@/lib/email/fonts";

export type RGB = [number, number, number];

export interface Palette5 { primaryColor: string | null; secondaryColor: string | null; accentColor: string | null; inkColor: string | null; canvasColor: string | null }
export interface ExtractedBrand extends Palette5 {
  /** The site's dark theme, when it has one. */
  dark: (Palette5 & { surfaceColor: string | null }) | null;
  headingFont: string | null;
  bodyFont: string | null;
  /** Font names as the site writes them (for "Söhne → closest: Inter"). */
  fontNames: { heading: string | null; body: string | null };
  /** Other brand-like colours found, for swapping a wrong guess in one click. */
  palette: string[];
  /** Diagnostics (only when asked for). */
  stats?: Record<string, unknown>;
}

// ---------- colour ----------

export const hex = (c: RGB) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();

function hslToRgb(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function oklchToRgb(L: number, C: number, H: number): RGB {
  const hr = (H * Math.PI) / 180;
  const a = C * Math.cos(hr), b = C * Math.sin(hr);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const [l, m, s] = [l_ ** 3, m_ ** 3, s_ ** 3];
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return lin.map((v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055)) as RGB;
}
const num = (s: string, pct = 1) => (s.endsWith("%") ? (parseFloat(s) / 100) * pct : parseFloat(s));

/** Parse a CSS colour (hex, rgb, hsl, oklch; space- or comma-separated). Transparent → null. */
export function parseColor(raw: string): RGB | null {
  const s = raw.trim().toLowerCase();
  let m = s.match(/#([0-9a-f]{3,8})\b/);
  if (m && [3, 4, 6, 8].includes(m[1]!.length)) {
    let h = m[1]!;
    if (h.length <= 4) h = h.split("").map((c) => c + c).join("");
    if (h.length === 8 && parseInt(h.slice(6, 8), 16) < 40) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  m = s.match(/rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)(?:[\s,/]+([\d.]+%?))?/);
  if (m) {
    if (m[4] !== undefined && num(m[4], 1) < 0.15) return null;
    return [num(m[1]!, 255), num(m[2]!, 255), num(m[3]!, 255)];
  }
  m = s.match(/hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?/);
  if (m) {
    if (m[4] !== undefined && num(m[4], 1) < 0.15) return null;
    return hslToRgb(+m[1]!, +m[2]! / 100, +m[3]! / 100);
  }
  m = s.match(/oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+%?))?/);
  if (m) {
    if (m[4] !== undefined && num(m[4], 1) < 0.15) return null;
    return oklchToRgb(num(m[1]!, 1), +m[2]!, +m[3]!);
  }
  // Tailwind-style bare channels, e.g. "--primary: 222 47% 11%" (used as hsl(var(--primary))).
  m = s.match(/^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (m) return hslToRgb(+m[1]!, +m[2]! / 100, +m[3]! / 100);
  if (s === "white") return [255, 255, 255];
  if (s === "black") return [0, 0, 0];
  return null;
}

export function hsl([r, g, b]: RGB) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
const neon = ([r, g, b]: RGB) => [r, g, b].every((v) => Math.round(v) === 0 || Math.round(v) === 255);
/** A colour that could be a brand colour: saturated, not near white/black, not a pure "neon" primary. */
export const brandy = (c: RGB) => { const { s, l } = hsl(c); return !neon(c) && s > 0.3 && l > 0.15 && l < 0.85; };
const hueGap = (a: RGB, b: RGB) => { const d = Math.abs(hsl(a).h - hsl(b).h); return Math.min(d, 360 - d); };
const isDarkBg = (c: RGB) => hsl(c).l < 0.3;
const isLightBg = (c: RGB) => hsl(c).l > 0.85;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- CSS ----------

interface Rule { selector: string; decls: Map<string, string>; dark: boolean }

const DARK_SEL = /(^|[\s,>+~(])(\.dark|\.theme-dark|\.dark-mode|\[data-(?:theme|mode|color-mode|color-scheme|bs-theme)\s*=\s*["']?dark["']?\])/i;

/** A tolerant CSS parser: rules with their selectors and declarations, and whether they apply in dark mode. */
export function parseCss(cssText: string): { rules: Rule[]; fontFaces: string[] } {
  const css = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: Rule[] = [];
  const fontFaces: string[] = [];
  const walk = (src: string, darkCtx: boolean, lightOnly: boolean) => {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf("{", i);
      if (open < 0) break;
      const prelude = src.slice(i, open).trim().replace(/^[;}\s]+/, "");
      let depth = 1, j = open + 1;
      while (j < src.length && depth) { if (src[j] === "{") depth++; else if (src[j] === "}") depth--; j++; }
      const body = src.slice(open + 1, j - 1);
      i = j;
      if (prelude.startsWith("@media")) {
        const dark = /prefers-color-scheme\s*:\s*dark/i.test(prelude);
        const light = /prefers-color-scheme\s*:\s*light/i.test(prelude);
        if (/print/i.test(prelude)) continue;
        walk(body, darkCtx || dark, lightOnly || light);
      } else if (/^@(supports|layer|container|scope)/i.test(prelude)) {
        walk(body, darkCtx, lightOnly);
      } else if (/^@font-face/i.test(prelude)) {
        const fam = body.match(/font-family\s*:\s*([^;]+)/i)?.[1];
        if (fam) fontFaces.push(fam.trim().replace(/^["']|["']$/g, ""));
      } else if (prelude.startsWith("@")) {
        continue;
      } else {
        const decls = new Map<string, string>();
        // Declarations only (skip nested rules, if any).
        for (const d of body.replace(/\{[^{}]*\}/g, "").split(";")) {
          const k = d.indexOf(":");
          if (k > 0) decls.set(d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).replace(/!important/i, "").trim());
        }
        if (decls.size) rules.push({ selector: prelude, decls, dark: (darkCtx || DARK_SEL.test(prelude)) && !lightOnly });
      }
    }
  };
  walk(css, false, false);
  return { rules, fontFaces };
}

/** Tailwind's built-in palette (--color-red-500…) and internals (--tw-*): defined on every Tailwind site, not brand colours. */
const TW_PALETTE = /^--(tw-|color-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+$)/;
const ICON_FONT = /icon|awesome|material|symbol|emoji|glyph|fallback/i;
const ROOTISH = /(^|,)\s*(:root|html|body|:host|\*|\.dark|\.light|\[data-theme[^\]]*\]|html\.[\w-]+|:root\.[\w-]+|:root\[[^\]]+\]|html\[[^\]]+\]|body\.[\w-]+)\s*(?=,|$)/i;
const PAGE = /(^|,)\s*(html|body|:root)\s*(?=,|$)/i;

function varMaps(rules: Rule[]) {
  // Variables set anywhere (e.g. next/font's ".__variable_x { --font-sans: … }" or theme classes)
  // are a fallback; :root/html/body definitions win.
  const anywhere = new Map<string, string>();
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  for (const r of rules) {
    for (const [k, v] of r.decls) {
      if (!k.startsWith("--")) continue;
      if (TW_PALETTE.test(k)) continue;
      if (!r.dark && !anywhere.has(k)) anywhere.set(k, v);
      if (ROOTISH.test(r.selector)) (r.dark ? dark : light).set(k, v);
    }
  }
  const lightAll = new Map([...anywhere, ...light]);
  const darkAll = new Map([...lightAll, ...dark]);
  return { light: lightAll, dark: darkAll, hasDark: dark.size > 0, count: anywhere.size };
}

function resolve(value: string, vars: Map<string, string>, depth = 0): string {
  if (depth > 8 || !value.includes("var(")) return value;
  return resolve(
    value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (_m, name: string, fb?: string) => vars.get(name) ?? fb ?? ""),
    vars,
    depth + 1,
  );
}

// ---------- fonts ----------

const fontKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const GENERIC = new Set(["serif", "sans-serif", "monospace", "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "cursive", "fantasy", "-apple-system", "blinkmacsystemfont", "segoe ui", "helvetica neue", "arial", "roboto", "apple color emoji", "segoe ui emoji", "segoe ui symbol", "noto color emoji", "inherit", "initial"]);

/** Turn a font-family token into candidate names: decodes next/font ("__Inter_d65c78") and variable-font names. */
function familyCandidates(token: string): string[] {
  let t = token.trim().replace(/^["']|["']$/g, "");
  const next = t.match(/^__([A-Za-z0-9_]+?)_[0-9a-f]{5,}$/);
  if (next) { if (/_Fallback$/i.test(next[1]!)) return []; t = next[1]!.replace(/_/g, " "); }
  const base = t.replace(/\s*(variable|vf|web|display|text|var)$/i, "").replace(/(Variable|VF|Var)$/, "").trim();
  const spaced = base.replace(/([a-z])([A-Z])/g, "$1 $2");
  // Brand-wrapped names ("NotionInter", "Acme Sans Inter"): also try the trailing words.
  const words = spaced.split(/\s+/);
  const tails = words.map((_, i) => words.slice(i).join(" ")).slice(1);
  return [...new Set([t, base, spaced, ...tails])];
}

function matchFont(stack: string | undefined): { id: string | null; raw: string | null; generic: "sans" | "serif" | "mono" | null } {
  if (!stack) return { id: null, raw: null, generic: null };
  const parts = stack.split(",").map((p) => p.trim()).filter(Boolean);
  let raw: string | null = null;
  for (const p of parts) {
    for (const cand of familyCandidates(p)) {
      const hit = FONTS.find((f) => fontKey(f.name) === fontKey(cand));
      if (hit && !(GENERIC.has(cand.toLowerCase()) && cand.toLowerCase() !== "roboto")) return { id: hit.id, raw: cand, generic: null };
      if (!raw && cand && !GENERIC.has(cand.toLowerCase()) && !/var\(/.test(cand)) raw = cand;
    }
  }
  const lower = stack.toLowerCase();
  const generic = /monospace|ui-monospace/.test(lower) ? "mono" : /(^|[\s,])(ui-)?serif\b/.test(lower.replace(/sans-serif/g, "")) ? "serif" : /sans|system-ui|-apple-system|helvetica|arial/.test(lower) ? "sans" : null;
  return { id: null, raw, generic };
}
const GENERIC_FONT: Record<"sans" | "serif" | "mono", string> = { sans: "inter", serif: "lora", mono: "jetbrains-mono" };

// ---------- extraction ----------

export function extractBrand(html: string, externalCss: string[], opts: { debug?: boolean } = {}): ExtractedBrand {
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  const { rules, fontFaces } = parseCss(inline + "\n" + externalCss.join("\n"));
  const vars = varMaps(rules);

  const meta = (media: RegExp | null) => {
    for (const m of html.matchAll(/<meta\b[^>]*name=["']theme-color["'][^>]*>/gi)) {
      const tag = m[0];
      const md = tag.match(/media=["']([^"']+)["']/i)?.[1] ?? "";
      if (media ? media.test(md) : !/dark/i.test(md)) return parseColor(tag.match(/content=["']([^"']+)["']/i)?.[1] ?? "");
    }
    return null;
  };
  const themeLight = meta(null);
  const themeDark = meta(/dark/i);

  // Page background + text, in light and dark (the same declarations, resolved with each variable set).
  const pageRules = rules.filter((r) => PAGE.test(r.selector));
  const pageValue = (props: string[], dark: boolean): RGB | null => {
    const set = pageRules.filter((r) => (dark ? true : !r.dark));
    for (const r of [...set].reverse()) {
      if (dark && !r.dark && set.some((x) => x.dark && props.some((p) => x.decls.has(p)))) continue;
      for (const p of props) {
        const v = r.decls.get(p);
        if (!v) continue;
        const c = parseColor(resolve(v, dark ? vars.dark : vars.light));
        if (c) return c;
      }
    }
    return null;
  };
  const bg = (dark: boolean) => pageValue(["background-color", "background"], dark);
  const fg = (dark: boolean) => pageValue(["color"], dark);

  // Brand-named variables, buttons, then everything else (fills weigh more than text).
  const namedVars = (map: Map<string, string>, re: RegExp) =>
    [...map.entries()].filter(([k]) => re.test(k)).map(([, v]) => parseColor(resolve(v, map))).filter((c): c is RGB => !!c && brandy(c));
  const scores = new Map<string, { c: RGB; n: number }>();
  const add = (c: RGB | null, w: number) => { if (!c || !brandy(c)) return; const k = hex(c); scores.set(k, { c, n: (scores.get(k)?.n ?? 0) + w }); };
  const buttons: RGB[] = [];
  for (const r of rules) {
    if (r.dark) continue;
    const isButton = /(^|[\s.#\-_[])(btn|button|cta)\b|button\b|\[type=["']?submit/i.test(r.selector);
    const isPrimary = /primary|brand|cta/i.test(r.selector);
    for (const [p, v] of r.decls) {
      if (p.startsWith("--")) {
        if (TW_PALETTE.test(p)) continue;
        // A colour defined as a variable: weak evidence on its own (palettes define many).
        const c = parseColor(resolve(v, vars.light));
        if (c) add(c, /primary|brand|accent|cta/i.test(p) ? 6 : 0.5);
        continue;
      }
      const c = parseColor(resolve(v, vars.light));
      if (!c) continue;
      const fill = /background|fill|border|outline/.test(p);
      add(c, (fill ? 3 : 1) * (isButton ? 3 : 1) * (isPrimary ? 2 : 1));
      if (isButton && /background/.test(p) && brandy(c)) buttons.push(c);
    }
  }
  for (const m of html.matchAll(/style=["']([^"']+)["']/gi)) for (const v of m[1]!.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]+\)|hsla?\([^)]+\)/gi) ?? []) add(parseColor(v), 1);
  // Backup: every colour literal in the CSS (fills count more), for sites whose rules we can't map.
  const rawCss = (inline + "\n" + externalCss.join("\n")).replace(/--(tw-|color-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)\s*:[^;}]+/g, "");
  for (const m of rawCss.matchAll(/([\w-]+)\s*:\s*[^;{}]*?(#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\(\s*\d+[,\s]+\d+[,\s]+\d+[^)]*\))/gi)) {
    add(parseColor(m[2]!), /background|fill|border/i.test(m[1]!) ? 0.6 : 0.2);
  }
  const ranked = [...scores.values()].sort((a, b) => b.n - a.n).map((x) => x.c);

  const pick = (sources: RGB[][]): RGB[] => {
    const out: RGB[] = [];
    for (const list of sources) for (const c of list) if (out.length < 3 && out.every((p) => hueGap(p, c) > 24 || Math.abs(hsl(p).l - hsl(c).l) > 0.25)) out.push(c);
    return out;
  };
  const primaryVars = namedVars(vars.light, /^--(?:[\w-]*-)?(primary|brand|accent|main|cta|link)(-[\w-]+)?$/i).filter((_, i) => i < 6);
  const lightPicks = pick([
    namedVars(vars.light, /^--(?:[\w-]*-)?(primary|brand)(-?(color|500|600|base|default))?$/i),
    buttons,
    themeLight && brandy(themeLight) ? [themeLight] : [],
    primaryVars,
    ranked,
  ]);

  // Fonts: body from html/body/:root, headings from h1–h3 (variables resolved).
  const famOf = (re: RegExp) => {
    const named = (s: string) => /[a-z]/i.test(s.replace(/var\([^)]*\)/g, "")) ? s : undefined;
    for (const r of [...rules].reverse()) if (!r.dark && re.test(r.selector) && r.decls.get("font-family")) { const v = named(resolve(r.decls.get("font-family")!, vars.light)); if (v) return v; }
    for (const r of [...rules].reverse()) if (!r.dark && re.test(r.selector) && r.decls.get("font")) { const v = named(resolve(r.decls.get("font")!, vars.light).replace(/^.*?\d+(px|rem|em|%)(\/[\d.]+\w*)?\s+/, "")); if (v) return v; }
    return undefined;
  };
  const faces = [...new Set(fontFaces)].filter((f) => !ICON_FONT.test(f));
  const googleFams = [...html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'>]+)/gi)].flatMap((m) => [...m[1]!.matchAll(/family=([^:&]+)/g)].map((f) => decodeURIComponent(f[1]!.replace(/\+/g, " "))));
  const bodyStack = famOf(PAGE) ?? (googleFams[0] ? `"${googleFams[0]}", sans-serif` : faces[0]);
  const headStack = famOf(/(^|,)\s*(h1|h2|h3|\.h1|\.heading|\.title|\.display)\b/i) ?? (googleFams[1] ? `"${googleFams[1]}"` : undefined);
  const body = matchFont(bodyStack);
  const head = matchFont(headStack);
  const bodyFont = body.id ?? (body.generic ? GENERIC_FONT[body.generic] : null);
  const headingFont = head.id ?? (head.generic ? GENERIC_FONT[head.generic] : null) ?? bodyFont;

  // Light palette. A dark-first site (dark page background) keeps Emolu's light defaults for light mode.
  const usage = (prop: RegExp, ok: (c: RGB) => boolean): RGB | null => {
    const n = new Map<string, { c: RGB; n: number }>();
    for (const r of rules) {
      if (r.dark) continue;
      for (const [p, v] of r.decls) {
        if (!prop.test(p)) continue;
        const c = parseColor(resolve(v, vars.light));
        if (c && ok(c)) { const k = hex(c); n.set(k, { c, n: (n.get(k)?.n ?? 0) + 1 }); }
      }
    }
    return [...n.values()].sort((a, b) => b.n - a.n)[0]?.c ?? null;
  };
  // Fallback page background: a light, near-neutral colour only (not a tinted card or badge).
  const lightBg = bg(false) ?? usage(/^background(-color)?$/, (c) => isLightBg(c) && hsl(c).s < 0.25 && hex(c) !== "#FFFFFF");
  const lightFg = fg(false) ?? usage(/^color$/, (c) => hsl(c).l < 0.3 && hsl(c).s < 0.4);
  // theme-color is often just the header's colour, so it only means "dark-first" for sites without a dark theme.
  const hasDarkTheme = rules.some((r) => r.dark);
  const darkFirst = lightBg ? isDarkBg(lightBg) : !hasDarkTheme && !!themeLight && isDarkBg(themeLight);
  // Monochrome brands (black buttons, no colour): use the text colour as the primary.
  const strongest = [...scores.values()].sort((a, b) => b.n - a.n)[0]?.n ?? 0;
  const mono = strongest < 3 && !buttons.length && !(themeLight && brandy(themeLight));
  if (mono) lightPicks.length = 0;
  const monoInk = lightFg && hsl(lightFg).l < 0.35 ? lightFg : ([17, 17, 17] as RGB);
  const light: Palette5 = {
    primaryColor: lightPicks[0] ? hex(lightPicks[0]) : mono ? hex(darkFirst ? [17, 17, 17] : monoInk) : null,
    secondaryColor: lightPicks[1] ? hex(lightPicks[1]) : null,
    accentColor: lightPicks[2] ? hex(lightPicks[2]) : null,
    inkColor: !darkFirst && lightFg && hsl(lightFg).l < 0.35 ? hex(lightFg) : null,
    canvasColor: !darkFirst && lightBg && isLightBg(lightBg) ? hex(lightBg.every((v) => v > 250) ? mix(lightBg, [244, 244, 245], 1) : lightBg) : null,
  };

  // Dark palette: from the dark theme (media query, .dark, data-theme) or a dark-first page.
  let dark: ExtractedBrand["dark"] = null;
  const darkBg = darkFirst ? (lightBg ?? themeLight) : vars.hasDark || rules.some((r) => r.dark) ? bg(true) : null;
  if ((darkBg && isDarkBg(darkBg)) || (themeDark && isDarkBg(themeDark))) {
    const canvas = darkBg && isDarkBg(darkBg) ? darkBg : themeDark!;
    const ink = (darkFirst ? lightFg : fg(true)) ?? [237, 237, 240];
    const darkPicks = pick([namedVars(vars.dark, /^--(?:[\w-]*-)?(primary|brand)(-?(color|500|400|base|default))?$/i), lightPicks]);
    const surfaceVar = [...vars.dark.entries()].find(([k]) => /^--(?:[\w-]*-)?(card|surface|panel|elevated)(-bg|-background)?$/i.test(k));
    const surface = surfaceVar ? parseColor(resolve(surfaceVar[1], vars.dark)) : null;
    // Monochrome brands invert in dark mode: the light text colour becomes the primary.
    const darkInk = hsl(ink).l > 0.6 ? hex(ink) : "#EDEDF0";
    dark = {
      primaryColor: mono ? darkInk : darkPicks[0] ? hex(darkPicks[0]) : light.primaryColor,
      secondaryColor: darkPicks[1] ? hex(darkPicks[1]) : light.secondaryColor,
      accentColor: darkPicks[2] ? hex(darkPicks[2]) : light.accentColor,
      inkColor: darkInk,
      canvasColor: hex(canvas),
      surfaceColor: hex(surface && isDarkBg(surface) && hex(surface) !== hex(canvas) ? surface : mix(canvas, [255, 255, 255], 0.06)),
    };
  }

  const palette = [...new Set([...lightPicks, ...ranked].map(hex))].slice(0, 10);
  const stats = opts.debug ? {
    rules: rules.length, darkRules: rules.filter((r) => r.dark).length, vars: vars.count, pageRules: pageRules.length,
    pageSelectors: pageRules.slice(0, 6).map((r) => r.selector.slice(0, 60) + " {" + [...r.decls.keys()].join(",").slice(0, 80) + "}"),
    bodyStack: bodyStack?.slice(0, 120) ?? null, headStack: headStack?.slice(0, 120) ?? null,
    googleFams, fontFaces: [...new Set(fontFaces)].slice(0, 8), buttons: buttons.slice(0, 5).map(hex),
    top: [...scores.values()].sort((a, b) => b.n - a.n).slice(0, 8).map((x) => `${hex(x.c)}:${Math.round(x.n)}`),
    themeLight: themeLight && hex(themeLight), themeDark: themeDark && hex(themeDark),
  } : undefined;
  return { ...light, dark, headingFont, bodyFont, fontNames: { heading: head.raw ?? body.raw, body: body.raw }, palette, stats };
}
