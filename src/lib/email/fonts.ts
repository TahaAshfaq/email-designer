/**
 * Fonts a brand can use. Google fonts load in Apple Mail, iOS Mail, Outlook for Mac and
 * most webmail previews; Gmail ignores web fonts and shows the fallback in each stack,
 * so every stack ends in a close, email-safe system font.
 */
export type FontCategory = "Sans serif" | "Serif" | "Display" | "Monospace" | "Email-safe";

export interface FontDef {
  id: string;
  name: string;
  category: FontCategory;
  /** CSS font-family stack, primary font first. */
  stack: string;
  /** Google Fonts css2 family spec, or null for system fonts. */
  google: string | null;
}

const SANS_FALLBACK = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SERIF_FALLBACK = "Georgia, 'Times New Roman', Times, serif";
const MONO_FALLBACK = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace";

const g = (id: string, name: string, category: FontCategory, google: string, fallback: string): FontDef => ({
  id,
  name,
  category,
  google,
  stack: `'${name}', ${fallback}`,
});

export const FONTS: FontDef[] = [
  // Sans serif — the workhorses of product and marketing email
  g("inter", "Inter", "Sans serif", "Inter:wght@400;500;600;700;800", SANS_FALLBACK),
  g("poppins", "Poppins", "Sans serif", "Poppins:wght@400;500;600;700;800", SANS_FALLBACK),
  g("roboto", "Roboto", "Sans serif", "Roboto:wght@400;500;700;900", SANS_FALLBACK),
  g("open-sans", "Open Sans", "Sans serif", "Open+Sans:wght@400;600;700;800", SANS_FALLBACK),
  g("lato", "Lato", "Sans serif", "Lato:wght@400;700;900", SANS_FALLBACK),
  g("montserrat", "Montserrat", "Sans serif", "Montserrat:wght@400;500;600;700;800", SANS_FALLBACK),
  g("dm-sans", "DM Sans", "Sans serif", "DM+Sans:wght@400;500;600;700;800", SANS_FALLBACK),
  g("manrope", "Manrope", "Sans serif", "Manrope:wght@400;500;600;700;800", SANS_FALLBACK),
  g("plus-jakarta-sans", "Plus Jakarta Sans", "Sans serif", "Plus+Jakarta+Sans:wght@400;500;600;700;800", SANS_FALLBACK),
  g("work-sans", "Work Sans", "Sans serif", "Work+Sans:wght@400;500;600;700;800", SANS_FALLBACK),
  g("nunito", "Nunito", "Sans serif", "Nunito:wght@400;600;700;800", SANS_FALLBACK),
  g("raleway", "Raleway", "Sans serif", "Raleway:wght@400;500;600;700;800", SANS_FALLBACK),
  g("source-sans-3", "Source Sans 3", "Sans serif", "Source+Sans+3:wght@400;600;700;800", SANS_FALLBACK),
  g("ibm-plex-sans", "IBM Plex Sans", "Sans serif", "IBM+Plex+Sans:wght@400;500;600;700", SANS_FALLBACK),
  g("space-grotesk", "Space Grotesk", "Sans serif", "Space+Grotesk:wght@400;500;600;700", SANS_FALLBACK),
  g("outfit", "Outfit", "Sans serif", "Outfit:wght@400;500;600;700;800", SANS_FALLBACK),
  // Serif — editorial, premium, newsletters
  g("playfair-display", "Playfair Display", "Serif", "Playfair+Display:wght@400;500;600;700;800", SERIF_FALLBACK),
  g("merriweather", "Merriweather", "Serif", "Merriweather:wght@400;700;900", SERIF_FALLBACK),
  g("lora", "Lora", "Serif", "Lora:wght@400;500;600;700", SERIF_FALLBACK),
  g("fraunces", "Fraunces", "Serif", "Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700", SERIF_FALLBACK),
  g("dm-serif-display", "DM Serif Display", "Serif", "DM+Serif+Display", SERIF_FALLBACK),
  g("libre-baskerville", "Libre Baskerville", "Serif", "Libre+Baskerville:wght@400;700", SERIF_FALLBACK),
  g("cormorant-garamond", "Cormorant Garamond", "Serif", "Cormorant+Garamond:wght@400;500;600;700", SERIF_FALLBACK),
  g("eb-garamond", "EB Garamond", "Serif", "EB+Garamond:wght@400;500;600;700", SERIF_FALLBACK),
  // Display — headlines only
  g("oswald", "Oswald", "Display", "Oswald:wght@400;500;600;700", "'Arial Narrow', " + SANS_FALLBACK),
  g("bebas-neue", "Bebas Neue", "Display", "Bebas+Neue", "'Arial Narrow', Impact, " + SANS_FALLBACK),
  g("archivo-black", "Archivo Black", "Display", "Archivo+Black", "'Arial Black', " + SANS_FALLBACK),
  // Monospace — technical, developer brands
  g("jetbrains-mono", "JetBrains Mono", "Monospace", "JetBrains+Mono:wght@400;600;700", MONO_FALLBACK),
  g("ibm-plex-mono", "IBM Plex Mono", "Monospace", "IBM+Plex+Mono:wght@400;500;600;700", MONO_FALLBACK),
  g("space-mono", "Space Mono", "Monospace", "Space+Mono:wght@400;700", MONO_FALLBACK),
  // Email-safe system fonts — identical everywhere, nothing to load
  { id: "arial", name: "Arial", category: "Email-safe", google: null, stack: "Arial, Helvetica, sans-serif" },
  { id: "helvetica", name: "Helvetica", category: "Email-safe", google: null, stack: "Helvetica, Arial, sans-serif" },
  { id: "verdana", name: "Verdana", category: "Email-safe", google: null, stack: "Verdana, Geneva, sans-serif" },
  { id: "trebuchet", name: "Trebuchet MS", category: "Email-safe", google: null, stack: "'Trebuchet MS', Helvetica, sans-serif" },
  { id: "georgia", name: "Georgia", category: "Email-safe", google: null, stack: "Georgia, 'Times New Roman', serif" },
  { id: "times", name: "Times New Roman", category: "Email-safe", google: null, stack: "'Times New Roman', Times, serif" },
  { id: "courier", name: "Courier New", category: "Email-safe", google: null, stack: "'Courier New', Courier, monospace" },
];

export const FONT_CATEGORIES: FontCategory[] = ["Sans serif", "Serif", "Display", "Monospace", "Email-safe"];

const BY_ID = new Map(FONTS.map((f) => [f.id, f]));

/** Older documents used three generic styles; map them to real fonts. */
const LEGACY: Record<string, string> = { sans: "inter", serif: "fraunces", mono: "jetbrains-mono" };

export function fontId(v: unknown, fallback = "inter"): string {
  if (typeof v !== "string") return fallback;
  const id = LEGACY[v] ?? v;
  return BY_ID.has(id) ? id : fallback;
}

export function getFont(id: string): FontDef {
  return BY_ID.get(fontId(id)) ?? BY_ID.get("inter")!;
}

/** One Google Fonts stylesheet URL for these font ids, or null if none need loading. */
export function googleFontsUrl(ids: string[], opts: { text?: string } = {}): string | null {
  const fams = [...new Set(ids.map((id) => getFont(id).google).filter((x): x is string => !!x))];
  if (!fams.length) return null;
  const text = opts.text ? `&text=${encodeURIComponent(opts.text)}` : "";
  return `https://fonts.googleapis.com/css2?${fams.map((f) => `family=${f}`).join("&")}&display=swap${text}`;
}
