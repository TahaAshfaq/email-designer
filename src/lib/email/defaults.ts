import { fontId } from "./fonts";
import {
  Brand,
  EmailDoc,
  SECTION_VARIANTS,
  Section,
  Section as SectionSchema,
  SectionOf,
  SectionType,
  StylePreset,
  Theme,
} from "./schema";

export function uid(prefix = "s"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export const DEFAULT_THEME: Theme = {
  preset: "minimal",
  layout: "card",
  corners: "soft",
  buttonShape: "rounded",
  headingFont: null,
  bodyFont: null,
  primaryColor: null,
  accentColor: null,
  canvasColor: null,
};

export const DEFAULT_BRAND: Brand = {
  name: "Northwind",
  logoUrl: null,
  website: "https://example.com",
  primaryColor: "#4F46E5",
  secondaryColor: "#8B5CF6",
  accentColor: "#F59E0B",
  gradient: null,
  inkColor: "#0F172A",
  canvasColor: "#F4F4F5",
  darkEnabled: false,
  dark: {
    primaryColor: "#818CF8",
    secondaryColor: "#A78BFA",
    accentColor: "#FBBF24",
    canvasColor: "#09090B",
    surfaceColor: "#18181B",
    inkColor: "#F4F4F5",
  },
  headingFont: "inter",
  bodyFont: "inter",
  buttonFont: null,
  voice: "Confident, warm and concise. Plain words, no hype, short sentences.",
  address: "100 Market Street, San Francisco, CA",
};

const base = { background: "surface", padding: "normal", align: "left", bgColor: null, bgImage: null, bgDim: null } as const;

/** A blank, sensible section of each type: used by "Add section" in the editor. */
export function newSection<T extends SectionType>(type: T, brand: Brand): SectionOf<T> {
  const id = uid();
  const link = { label: "Learn more", url: brand.website ?? "https://example.com" };
  const map: { [K in SectionType]: () => SectionOf<K> } = {
    header: () => ({ type: "header", variant: "logo-left", id, ...base, padding: "compact", links: [] }),
    hero: () => ({
      type: "hero", variant: "centered", id, ...base, align: "center", padding: "spacious",
      eyebrow: "New", headline: "A headline that says one thing well",
      subheadline: "One or two sentences that explain why it matters to the reader.",
      button: { label: "Get started", url: link.url }, secondaryLink: null, imageUrl: null, imageAlt: null,
    }),
    text: () => ({
      type: "text", variant: "default", id, ...base, heading: null, imageUrl: null, imageAlt: null, listStyle: null,
      body: "Write your message here. Keep paragraphs short.\n\nA second paragraph adds detail.",
    }),
    features: () => ({
      type: "features", variant: "grid-3", id, ...base, heading: "What's included", intro: null,
      items: [
        { icon: "⚡", title: "Fast", body: "Explain the first benefit in a sentence." },
        { icon: "🔒", title: "Secure", body: "Explain the second benefit in a sentence." },
        { icon: "✨", title: "Simple", body: "Explain the third benefit in a sentence." },
      ],
    }),
    cta: () => ({
      type: "cta", variant: "card", id, ...base, align: "center", headline: "Ready to try it?",
      body: "A short line that removes the last bit of hesitation.", button: { label: "Get started", url: link.url }, note: null,
    }),
    image: () => ({ type: "image", variant: "rounded", id, ...base, url: null, alt: "Image", caption: null, link: null }),
    stats: () => ({
      type: "stats", variant: "row", id, ...base, align: "center", heading: null,
      items: [ { value: "2×", label: "faster" }, { value: "98%", label: "satisfaction" }, { value: "10k+", label: "teams" } ],
    }),
    quote: () => ({
      type: "quote", variant: "card", id, ...base, quote: "This changed how our team works.",
      author: "Alex Rivera", role: "Head of Growth, Acme", avatarUrl: null,
    }),
    products: () => ({
      type: "products", variant: "grid-2", id, ...base, heading: "Picked for you",
      items: [
        { imageUrl: null, title: "Product one", description: "Short description.", price: "$49", button: { label: "Shop now", url: link.url } },
        { imageUrl: null, title: "Product two", description: "Short description.", price: "$79", button: { label: "Shop now", url: link.url } },
      ],
    }),
    event: () => ({
      type: "event", variant: "ticket", id, ...base, title: "Event name", date: "Thursday, March 12",
      time: "6:00 – 8:00 PM", location: "Online", description: null, button: { label: "Save your seat", url: link.url },
    }),
    divider: () => ({ type: "divider", variant: "line", id, ...base, padding: "compact" }),
    signature: () => ({
      type: "signature", variant: "simple", id, ...base, signoff: "Best,", name: "Your Name",
      title: "Your role", company: brand.name, avatarUrl: null, email: null, phone: null,
    }),
    footer: () => ({
      type: "footer", variant: "centered", id, ...base, align: "center", background: "canvas",
      companyName: brand.name, address: brand.address, links: [], note: "You're receiving this because you signed up.",
      unsubscribeLabel: "Unsubscribe",
    }),
  };
  return map[type]() as SectionOf<T>;
}

// ---------- lenient normalisation (AI output, stored docs) ----------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : d);
const nstr = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const oneOf = <T extends string>(v: unknown, opts: readonly T[], d: T): T =>
  typeof v === "string" && (opts as readonly string[]).includes(v) ? (v as T) : d;
const link = (v: unknown): { label: string; url: string } | null =>
  isObj(v) && str(v.label) ? { label: str(v.label), url: str(v.url, "#") || "#" } : null;
const links = (v: unknown) => (Array.isArray(v) ? v.map(link).filter((x): x is NonNullable<typeof x> => !!x) : []);
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);

export function normalizeSection(raw: unknown, brand: Brand): Section | null {
  if (!isObj(raw)) return null;
  const type = raw.type as SectionType;
  if (!(type in SECTION_VARIANTS)) return null;
  const blank = newSection(type, brand) as Obj;
  const out: Obj = { ...blank };
  out.id = nstr(raw.id) ?? uid();
  out.variant = oneOf(raw.variant, SECTION_VARIANTS[type], blank.variant as string);
  out.background = oneOf(raw.background, ["surface", "tint", "primary", "dark", "canvas"] as const, blank.background as "surface");
  out.padding = oneOf(raw.padding, ["compact", "normal", "spacious"] as const, blank.padding as "normal");
  out.align = oneOf(raw.align, ["left", "center"] as const, blank.align as "left");
  out.bgColor = typeof raw.bgColor === "string" && isHex(raw.bgColor) ? raw.bgColor : null;
  out.bgImage = typeof raw.bgImage === "string" && /^https:\/\//.test(raw.bgImage) ? raw.bgImage : null;
  if (type === "text") out.listStyle = ["bullets", "numbers", "checks", "icons"].includes(raw.listStyle as string) ? raw.listStyle : null;
  out.bgDim = typeof raw.bgDim === "number" && isFinite(raw.bgDim) ? Math.max(0, Math.min(0.9, raw.bgDim)) : null;

  for (const [k, def] of Object.entries(blank)) {
    if (["id", "type", "variant", "background", "padding", "align", "bgColor", "bgImage", "bgDim", "listStyle"].includes(k)) continue;
    const v = raw[k];
    if (k === "links") out[k] = links(v);
    else if (k === "button" || k === "secondaryLink") out[k] = link(v) ?? (type === "cta" && k === "button" ? def : null);
    else if (k === "items") {
      const items = arr(v);
      if (type === "features") out.items = items.map((i) => ({ icon: nstr(i.icon), title: str(i.title), body: str(i.body) }));
      else if (type === "stats") out.items = items.map((i) => ({ value: str(i.value), label: str(i.label) }));
      else if (type === "products")
        out.items = items.map((i) => ({
          imageUrl: nstr(i.imageUrl), title: str(i.title), description: nstr(i.description), price: nstr(i.price), button: link(i.button),
        }));
    } else if (def === null || (k in raw && v === null && isNullable(type, k))) out[k] = nstr(v);
    else if (typeof def === "string") out[k] = typeof v === "string" ? v : def;
  }
  return out as Section;
}

export function normalizeDoc(raw: unknown, brand: Brand): EmailDoc {
  const r = isObj(raw) ? raw : {};
  const t = isObj(r.theme) ? r.theme : {};
  const theme: Theme = {
    preset: oneOf(t.preset, StylePreset.options, DEFAULT_THEME.preset),
    layout: oneOf(t.layout, ["card", "full"] as const, DEFAULT_THEME.layout),
    corners: oneOf(t.corners, ["sharp", "soft", "round"] as const, DEFAULT_THEME.corners),
    buttonShape: oneOf(t.buttonShape, ["pill", "rounded", "square"] as const, DEFAULT_THEME.buttonShape),
    headingFont: themeFont(t.headingFont),
    bodyFont: themeFont(t.bodyFont),
    primaryColor: isHex(t.primaryColor) ? (t.primaryColor as string) : null,
    accentColor: isHex(t.accentColor) ? (t.accentColor as string) : null,
    canvasColor: isHex(t.canvasColor) ? (t.canvasColor as string) : null,
  };
  const seen = new Set<string>();
  const sections = arr(r.sections)
    .map((s) => normalizeSection(s, brand))
    .filter((s): s is Section => !!s)
    .map((s) => {
      if (seen.has(s.id)) s = { ...s, id: uid() };
      seen.add(s.id);
      return s;
    });
  return { theme, sections };
}

/** True when the schema allows `null` for this field of this section type. */
function isNullable(type: SectionType, key: string): boolean {
  const schema = SectionSchema.options.find((o) => o.shape.type.value === type);
  const field = schema?.shape[key as keyof typeof schema.shape] as { safeParse?: (v: unknown) => { success: boolean } } | undefined;
  return !!field?.safeParse?.(null).success;
}

/** A theme font: a known font id, or null to use the brand font ("sans" from older docs too). */
function themeFont(v: unknown): string | null {
  if (typeof v !== "string" || v === "sans" || !v) return null;
  const id = fontId(v, "");
  return id || null;
}

const hexOr = (v: unknown, d: string) => (isHex(v) ? (v as string) : d);

function normalizeGradient(v: unknown): Brand["gradient"] {
  if (!isObj(v) || !Array.isArray(v.stops)) return null;
  const stops = v.stops.filter(isHex).slice(0, 3) as string[];
  if (stops.length < 2) return null;
  const angle = typeof v.angle === "number" && isFinite(v.angle) ? ((Math.round(v.angle) % 360) + 360) % 360 : 135;
  return { angle, stops };
}

/** Brands saved by older versions lack newer fields: fill them in and map old font names. */
export function normalizeBrand(raw: unknown): Brand {
  const r = isObj(raw) ? raw : {};
  const d = isObj(r.dark) ? r.dark : {};
  const D = DEFAULT_BRAND;
  return {
    name: str(r.name, D.name) || D.name,
    logoUrl: nstr(r.logoUrl),
    website: nstr(r.website),
    primaryColor: hexOr(r.primaryColor, D.primaryColor),
    // null means "not part of the brand"; missing (older saves) gets the default.
    secondaryColor: r.secondaryColor === null ? null : hexOr(r.secondaryColor, D.secondaryColor!),
    accentColor: r.accentColor === null ? null : hexOr(r.accentColor, D.accentColor!),
    gradient: normalizeGradient(r.gradient),
    inkColor: hexOr(r.inkColor, D.inkColor),
    canvasColor: hexOr(r.canvasColor, D.canvasColor),
    darkEnabled: r.darkEnabled === true,
    dark: {
      primaryColor: hexOr(d.primaryColor, D.dark.primaryColor),
      secondaryColor: hexOr(d.secondaryColor, D.dark.secondaryColor),
      accentColor: hexOr(d.accentColor, D.dark.accentColor),
      canvasColor: hexOr(d.canvasColor, D.dark.canvasColor),
      surfaceColor: hexOr(d.surfaceColor, D.dark.surfaceColor),
      inkColor: hexOr(d.inkColor, D.dark.inkColor),
    },
    headingFont: fontId(r.headingFont, D.headingFont),
    bodyFont: fontId(r.bodyFont, D.bodyFont),
    buttonFont: typeof r.buttonFont === "string" && r.buttonFont ? fontId(r.buttonFont, D.bodyFont) : null,
    voice: str(r.voice, D.voice),
    address: nstr(r.address),
  };
}

export function isHex(v: unknown): boolean {
  return typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
}
