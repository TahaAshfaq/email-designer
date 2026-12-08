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
    eyebrowCase: "uppercase" | "none"; eyebrowTracking: string; eyebrowStyle: "text" | "pill";
  };
  space: { compact: number; normal: number; spacious: number; x: number };
  palette: (bg: SectionBackground) => Palette;
}

export interface TokenOptions {
  /** Use the brand's dark mode colours (editor preview of the email in dark mode). */
  dark?: boolean;
}

export function makeTokens(doc: EmailDoc, brand: Brand, opts: TokenOptions = {}): Tokens {
  const t = doc.theme;
  const white = "#FFFFFF";
  const dark = !!opts.dark;
  const D = brand.dark;

  // Colour tokens. Per-email overrides apply to the light version; dark mode uses the brand's dark set.
  const primary = dark ? D.primaryColor : (t.primaryColor ?? brand.primaryColor);
  const secondary = dark ? D.secondaryColor : brand.secondaryColor;
  const accent = dark ? D.accentColor : (t.accentColor ?? brand.accentColor);
  const ink = dark ? D.inkColor : brand.inkColor; // main text colour
  const surface = dark ? D.surfaceColor : white; // the email card
  let canvas = dark ? D.canvasColor : (t.canvasColor ?? brand.canvasColor);
  if (!dark && !t.canvasColor && t.preset === "editorial") canvas = mix(canvas, "#F3EBDD", 0.55);
  if (!dark && !t.canvasColor && t.preset === "playful") canvas = mix(secondary, white, 0.9);
  if (t.layout === "full" && !t.canvasColor) canvas = surface;

  // Text colours to choose between on any background: the light-mode ink and a light text colour.
  const darkInk = brand.inkColor;
  const lightInk = dark ? D.inkColor : white;

  const radius = { sharp: 0, soft: 10, round: 18 }[t.corners];
  const buttonRadius = { pill: "999px", rounded: `${Math.max(6, Math.min(radius, 10))}px`, square: "0px" }[t.buttonShape];

  const presetType = {
    minimal: { h1: 34, h1Line: 1.15, h1Weight: 650, h1Tracking: "-0.025em", h2: 24, h2Weight: 650, h2Tracking: "-0.015em", eyebrowStyle: "text" as const },
    bold: { h1: 44, h1Line: 1.05, h1Weight: 800, h1Tracking: "-0.035em", h2: 28, h2Weight: 800, h2Tracking: "-0.02em", eyebrowStyle: "pill" as const },
    editorial: { h1: 40, h1Line: 1.12, h1Weight: 500, h1Tracking: "-0.015em", h2: 26, h2Weight: 500, h2Tracking: "-0.01em", eyebrowStyle: "text" as const },
    playful: { h1: 38, h1Line: 1.1, h1Weight: 800, h1Tracking: "-0.02em", h2: 26, h2Weight: 750, h2Tracking: "-0.01em", eyebrowStyle: "pill" as const },
  }[t.preset];

  const type = {
    ...presetType,
    h3: 17,
    body: t.preset === "editorial" ? 17 : 16,
    bodyLine: t.preset === "editorial" ? 1.75 : 1.65,
    lead: 19,
    small: 13,
    eyebrowCase: "uppercase" as const,
    eyebrowTracking: "0.12em",
  };

  // Section backgrounds. "Tint" is built from the secondary colour.
  const tintBg = dark ? mix(secondary, surface, 0.82) : mix(secondary, white, 0.9);
  const darkBand = dark ? mix(surface, "#000000", 0.45) : mix(darkInk, "#000000", 0.15);

  const palette = (bgKey: SectionBackground): Palette => {
    const bg = { surface, tint: tintBg, primary, dark: darkBand, canvas }[bgKey];
    const fg = readableOn(bg, lightInk, darkInk);
    if (fg === lightInk && isDark(bg)) {
      const onPrimary = bgKey === "primary";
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
    const onPrimary = bgKey === "primary";
    const buttonBg = onPrimary ? fg : primary;
    return {
      bg,
      heading: fg,
      text: mix(fg, bg, 0.16),
      muted: mix(fg, bg, 0.42),
      subtle: mix(fg, bg, 0.58),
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
    fontIds: [headingId, bodyId, buttonId],
    type,
    space: { compact: 20, normal: 36, spacious: 56, x: 40 },
    palette,
  };
}
