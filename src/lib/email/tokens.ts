import { getFont } from "./fonts";
import { Brand, EmailDoc, SectionBackground } from "./schema";

// ---------- colour helpers ----------

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]: [number, number, number]): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}
/** Mix colour a toward b by t (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
function luminance(hex: string): number {
  const c = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
/** Move `fg` toward black or white until it reads on `bg` at the given contrast ratio. */
export function ensureContrast(fg: string, bg: string, min = 4.5): string {
  const toward = isDark(bg) ? "#FFFFFF" : "#000000";
  let c = fg;
  for (let i = 0; i < 20 && contrastRatio(c, bg) < min; i++) c = mix(c, toward, 0.12);
  return c;
}

export function isDark(hex: string): boolean {
  return luminance(hex) < 0.4;
}
/** Pick whichever of the candidates reads best on bg. */
export function readableOn(bg: string, ...candidates: string[]): string {
  return candidates.reduce((best, c) => (contrastRatio(c, bg) > contrastRatio(best, bg) ? c : best));
}

// ---------- design tokens ----------

export interface Palette {
  bg: string;
  heading: string;
  text: string;
  muted: string;
  subtle: string;
  border: string;
  tint: string; // a soft panel on this background
  accentText: string; // eyebrow / links
  buttonBg: string;
  buttonText: string;
  chipBg: string;
  chipText: string;
  /** Accent as a fill (badges, step numbers, quote marks) and the text colour that reads on it. */
  accentFill: string;
  onAccent: string;
  /** Accent as text on this background, nudged until it is readable (4.5:1). */
  accentInk: string;
}

export interface Tokens {
  primary: string;
  accent: string;
  ink: string;
  canvas: string;
  surface: string;
  radius: number; // cards and images
  buttonRadius: string;
  headingFont: string;
  bodyFont: string;
  /** Buttons: the brand button font, or the body font when none is set. */
  buttonFont: string;
  /** Font ids used, for loading web fonts. */
  fontIds: string[];
  type: {
    h1: number; h1Line: number; h1Weight: number; h1Tracking: string;
    h2: number; h2Weight: number; h2Tracking: string;
    h3: number; body: number; bodyLine: number; lead: number; small: number;
    eyebrowCase: "uppercase" | "none"; eyebrowTracking: string; eyebrowStyle: EyebrowStyle;
    headingCase: "uppercase" | "none";
  };
  space: { compact: number; normal: number; spacious: number; x: number };
  /** The decoration side of the style recipe. */
  style: StyleDecor;
  /** CSS gradient for buttons and brand bands, or null. */
  gradient: string | null;
  /** Monospace stack (Tech style labels). */
  monoFont: string;
  /** Colours for a section background; `custom` (a hex) overrides the preset colour. */
  palette: (bg: SectionBackground, custom?: string | null) => Palette;
}

export type EyebrowStyle = "text" | "pill" | "bar" | "mono" | "rule" | "plain";

export interface StyleDecor {
  /** Filled buttons, or outlined ones (Elegant). */
  button: "filled" | "outline";
  buttonCase: "uppercase" | "none";
  buttonSize: "md" | "sm";
  /** Icon chips: soft rounded square, circle, square, or outlined square. */
  chip: "soft" | "circle" | "square" | "outline";
  /** Border drawn around the email card, in px (0 = none). */
  cardBorder: number;
  cardBorderStrong: boolean;
  /** Hairline rules between sections that share a background. */
  rules: boolean;
}

interface Recipe {
  h1: number; h1Line: number; h1Weight: number; h1Tracking: string;
  h2: number; h2Weight: number; h2Tracking: string;
  body: number; bodyLine: number; lead: number;
  eyebrowStyle: EyebrowStyle; eyebrowTracking: string;
  headingCase: "uppercase" | "none";
  spaceScale: number; x: number;
  decor: StyleDecor;
}

const decor = (d: Partial<StyleDecor>): StyleDecor => ({ button: "filled", buttonCase: "none", buttonSize: "md", chip: "soft", cardBorder: 0, cardBorderStrong: false, rules: false, ...d });

/** Each style is a full recipe: type scale, spacing, and decoration. The brand's colours and fonts stay. */
export const RECIPES: Record<EmailDoc["theme"]["preset"], Recipe> = {
  minimal: { h1: 34, h1Line: 1.15, h1Weight: 650, h1Tracking: "-0.025em", h2: 24, h2Weight: 650, h2Tracking: "-0.015em", body: 16, bodyLine: 1.65, lead: 19, eyebrowStyle: "text", eyebrowTracking: "0.12em", headingCase: "none", spaceScale: 1.1, x: 44, decor: decor({}) },
  bold: { h1: 50, h1Line: 1.02, h1Weight: 800, h1Tracking: "-0.04em", h2: 32, h2Weight: 800, h2Tracking: "-0.025em", body: 17, bodyLine: 1.6, lead: 20, eyebrowStyle: "pill", eyebrowTracking: "0.1em", headingCase: "none", spaceScale: 1.15, x: 40, decor: decor({ chip: "circle" }) },
  editorial: { h1: 42, h1Line: 1.1, h1Weight: 500, h1Tracking: "-0.015em", h2: 27, h2Weight: 500, h2Tracking: "-0.01em", body: 17, bodyLine: 1.75, lead: 20, eyebrowStyle: "text", eyebrowTracking: "0.2em", headingCase: "none", spaceScale: 1.05, x: 60, decor: decor({ chip: "outline", rules: true }) },
  playful: { h1: 38, h1Line: 1.1, h1Weight: 800, h1Tracking: "-0.02em", h2: 26, h2Weight: 750, h2Tracking: "-0.01em", body: 16, bodyLine: 1.65, lead: 19, eyebrowStyle: "pill", eyebrowTracking: "0.08em", headingCase: "none", spaceScale: 1, x: 40, decor: decor({ chip: "circle" }) },
  classic: { h1: 32, h1Line: 1.2, h1Weight: 700, h1Tracking: "-0.01em", h2: 23, h2Weight: 700, h2Tracking: "-0.005em", body: 16, bodyLine: 1.6, lead: 18, eyebrowStyle: "bar", eyebrowTracking: "0.1em", headingCase: "none", spaceScale: 0.9, x: 36, decor: decor({ chip: "square", cardBorder: 1, buttonCase: "uppercase" }) },
  elegant: { h1: 30, h1Line: 1.3, h1Weight: 400, h1Tracking: "0.14em", h2: 20, h2Weight: 400, h2Tracking: "0.14em", body: 16, bodyLine: 1.8, lead: 18, eyebrowStyle: "rule", eyebrowTracking: "0.32em", headingCase: "uppercase", spaceScale: 1.35, x: 56, decor: decor({ button: "outline", buttonCase: "uppercase", chip: "outline", rules: true }) },
  tech: { h1: 36, h1Line: 1.1, h1Weight: 700, h1Tracking: "-0.035em", h2: 25, h2Weight: 700, h2Tracking: "-0.025em", body: 15, bodyLine: 1.6, lead: 18, eyebrowStyle: "mono", eyebrowTracking: "0.06em", headingCase: "none", spaceScale: 0.9, x: 36, decor: decor({ chip: "outline", cardBorder: 2, cardBorderStrong: true }) },
  personal: { h1: 26, h1Line: 1.25, h1Weight: 650, h1Tracking: "-0.015em", h2: 20, h2Weight: 650, h2Tracking: "-0.01em", body: 16, bodyLine: 1.7, lead: 17, eyebrowStyle: "plain", eyebrowTracking: "0", headingCase: "none", spaceScale: 0.75, x: 32, decor: decor({ buttonSize: "sm" }) },
};

export interface TokenOptions {
  /** Use the brand's dark mode colours (editor preview of the email in dark mode). */
  dark?: boolean;
}

export function makeTokens(doc: EmailDoc, brand: Brand, opts: TokenOptions = {}): Tokens {
  const t = doc.theme;
  const white = "#FFFFFF";
  const dark = !!opts.dark;
  const D = brand.dark;
  const R = RECIPES[t.preset] ?? RECIPES.minimal;

  // Colour tokens. Per-email overrides apply to the light version; dark mode uses the brand's dark set.
  const primary = dark ? D.primaryColor : (t.primaryColor ?? brand.primaryColor);
  // Secondary and accent are optional brand roles: without them, tints and highlights come from the primary.
  const secondary = brand.secondaryColor ? (dark ? D.secondaryColor : brand.secondaryColor) : primary;
  const accent = t.accentColor && !dark ? t.accentColor : brand.accentColor ? (dark ? D.accentColor : brand.accentColor) : primary;
  // A brand gradient replaces the primary fill on buttons and brand bands (only when the primary isn't overridden).
  const g = brand.gradient && !(t.primaryColor && !dark) ? brand.gradient : null;
  const gradient = g ? `linear-gradient(${g.angle}deg, ${g.stops.join(", ")})` : null;
  const ink = dark ? D.inkColor : brand.inkColor; // main text colour
  // The email card. Editorial and Elegant use a warm paper white.
  const surface = dark ? D.surfaceColor : t.preset === "editorial" ? "#FFFDF8" : t.preset === "elegant" ? "#FBF8F3" : white;
  let canvas = dark ? D.canvasColor : (t.canvasColor ?? brand.canvasColor);
  if (!t.canvasColor) {
    if (dark) {
      if (t.preset === "elegant" || t.preset === "tech") canvas = mix(canvas, "#000000", 0.4);
    } else if (t.preset === "editorial") canvas = mix(canvas, "#F3EBDD", 0.55);
    else if (t.preset === "playful") canvas = mix(secondary, white, 0.9);
    else if (t.preset === "classic") canvas = mix(canvas, "#D9DDE3", 0.5);
    else if (t.preset === "elegant") canvas = mix(brand.inkColor, "#000000", 0.55);
    else if (t.preset === "tech") canvas = mix(canvas, "#E9EBEF", 0.6);
  }
  if (t.layout === "full" && !t.canvasColor) canvas = surface;

  // Text colours to choose between on any background: the light-mode ink and a light text colour.
  const darkInk = brand.inkColor;
  const lightInk = dark ? D.inkColor : white;

  const radius = { sharp: 0, soft: 10, round: 18 }[t.corners];
  const buttonRadius = { pill: "999px", rounded: `${Math.max(6, Math.min(radius, 10))}px`, square: "0px" }[t.buttonShape];

  const type = {
    h1: R.h1, h1Line: R.h1Line, h1Weight: R.h1Weight, h1Tracking: R.h1Tracking,
    h2: R.h2, h2Weight: R.h2Weight, h2Tracking: R.h2Tracking,
    h3: 17,
    body: R.body,
    bodyLine: R.bodyLine,
    lead: R.lead,
    small: 13,
    eyebrowCase: (R.eyebrowStyle === "plain" ? "none" : "uppercase") as "uppercase" | "none",
    eyebrowTracking: R.eyebrowTracking,
    eyebrowStyle: R.eyebrowStyle,
    headingCase: R.headingCase,
  };

  // Section backgrounds. "Tint" is built from the secondary colour.
  const tintBg = dark ? mix(secondary, surface, 0.82) : mix(secondary, white, 0.9);
  const darkBand = dark ? mix(surface, "#000000", 0.45) : mix(darkInk, "#000000", 0.15);

  const palette = (bgKey: SectionBackground, custom?: string | null): Palette => {
    const bg = custom ?? { surface, tint: tintBg, primary, dark: darkBand, canvas }[bgKey];
    const fg = readableOn(bg, lightInk, darkInk);
    if (fg === lightInk && isDark(bg)) {
      const onPrimary = bgKey === "primary" && !custom;
      const buttonBg = onPrimary ? lightInk : contrastRatio(primary, bg) >= 2.2 ? primary : accent;
      return {
        bg,
        heading: fg,
        text: mix(fg, bg, 0.12),
        muted: mix(fg, bg, 0.32),
        subtle: mix(fg, bg, 0.5),
        border: mix(fg, bg, 0.8),
        tint: mix(fg, bg, 0.9),
        accentText: onPrimary ? mix(fg, bg, 0.15) : readableOn(bg, primary, mix(primary, white, 0.35), accent, fg),
        buttonBg,
        buttonText: readableOn(buttonBg, white, darkInk, primary),
        chipBg: mix(fg, bg, 0.86),
        chipText: fg,
        accentFill: accent,
        onAccent: readableOn(accent, white, darkInk),
        accentInk: ensureContrast(accent, bg),
      };
    }
    // On a light primary band (e.g. a pale dark-mode primary) a primary button would vanish:
    // use the text colour for the button and links there instead.
    const onPrimary = bgKey === "primary" && !custom;
    // On a custom colour the primary button may vanish: fall back to the text colour.
    const buttonBg = onPrimary || (custom && contrastRatio(primary, bg) < 2.2) ? fg : primary;
    return {
      bg,
      heading: fg,
      text: mix(fg, bg, onPrimary ? 0.1 : 0.16),
      muted: mix(fg, bg, onPrimary ? 0.24 : 0.42),
      subtle: mix(fg, bg, onPrimary ? 0.36 : 0.58),
      border: mix(fg, bg, 0.88),
      tint: bgKey === "tint" ? surface : mix(secondary, white, 0.9),
      accentText: onPrimary ? mix(fg, bg, 0.1) : readableOn(bg, primary, mix(primary, darkInk, 0.35)),
      buttonBg,
      buttonText: readableOn(buttonBg, white, darkInk),
      chipBg: bgKey === "tint" ? surface : mix(primary, white, 0.9),
      chipText: mix(primary, darkInk, 0.25),
      accentFill: accent,
      onAccent: readableOn(accent, white, darkInk),
      accentInk: ensureContrast(accent, bg),
    };
  };

  const headingId = t.headingFont ?? brand.headingFont;
  const bodyId = t.bodyFont ?? brand.bodyFont;
  const buttonId = brand.buttonFont ?? bodyId;

  return {
    primary,
    accent,
    ink,
    canvas,
    surface,
    radius,
    buttonRadius,
    headingFont: getFont(headingId).stack,
    bodyFont: getFont(bodyId).stack,
    buttonFont: getFont(buttonId).stack,
    fontIds: t.preset === "tech" ? [headingId, bodyId, buttonId, "jetbrains-mono"] : [headingId, bodyId, buttonId],
    type,
    space: { compact: Math.round(20 * R.spaceScale), normal: Math.round(36 * R.spaceScale), spacious: Math.round(56 * R.spaceScale), x: R.x },
    style: R.decor,
    gradient,
    monoFont: getFont("jetbrains-mono").stack,
    palette,
  };
}
