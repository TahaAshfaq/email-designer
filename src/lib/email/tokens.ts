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
export function isDark(hex: string): boolean {
  return luminance(hex) < 0.4;
}
/** Pick whichever of the candidates reads best on bg. */
export function readableOn(bg: string, ...candidates: string[]): string {
  return candidates.reduce((best, c) => (contrastRatio(c, bg) > contrastRatio(best, bg) ? c : best));
}

// ---------- fonts ----------

export const FONT_STACKS = {
  sans: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  serif: "Fraunces, 'Iowan Old Style', Georgia, 'Times New Roman', serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
} as const;

export const WEB_FONTS = {
  sans: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
  serif: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&display=swap",
  mono: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap",
} as const;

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
  type: {
    h1: number; h1Line: number; h1Weight: number; h1Tracking: string;
    h2: number; h2Weight: number; h2Tracking: string;
    h3: number; body: number; bodyLine: number; lead: number; small: number;
    eyebrowCase: "uppercase" | "none"; eyebrowTracking: string; eyebrowStyle: "text" | "pill";
  };
  space: { compact: number; normal: number; spacious: number; x: number };
  palette: (bg: SectionBackground) => Palette;
}

export function makeTokens(doc: EmailDoc, brand: Brand): Tokens {
  const t = doc.theme;
  const primary = t.primaryColor ?? brand.primaryColor;
  const accent = t.accentColor ?? brand.accentColor;
  const ink = brand.inkColor;
  const white = "#FFFFFF";

  let canvas = t.canvasColor ?? brand.canvasColor;
  if (!t.canvasColor && t.preset === "editorial") canvas = mix(canvas, "#F3EBDD", 0.55);
  if (!t.canvasColor && t.preset === "playful") canvas = mix(primary, white, 0.9);
  const surface = t.layout === "full" ? white : white;
  if (t.layout === "full" && !t.canvasColor) canvas = white;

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

  const darkBg = mix(ink, "#000000", 0.15);

  const palette = (bgKey: SectionBackground): Palette => {
    const bg = { surface, tint: mix(primary, white, 0.93), primary, dark: darkBg, canvas }[bgKey];
    if (isDark(bg)) {
      const heading = white;
      const onPrimaryButton = bgKey === "primary";
      const buttonBg = onPrimaryButton ? white : contrastRatio(primary, bg) >= 2.2 ? primary : accent;
      return {
        bg,
        heading,
        text: mix(white, bg, 0.12),
        muted: mix(white, bg, 0.32),
        subtle: mix(white, bg, 0.5),
        border: mix(white, bg, 0.8),
        tint: mix(white, bg, 0.9),
        accentText: bgKey === "primary" ? mix(white, bg, 0.15) : readableOn(bg, mix(primary, white, 0.35), accent, white),
        buttonBg,
        buttonText: readableOn(buttonBg, white, ink, primary),
        chipBg: mix(white, bg, 0.86),
        chipText: white,
      };
    }
    const tintOnThis = bgKey === "tint" ? white : mix(primary, white, 0.93);
    return {
      bg,
      heading: ink,
      text: mix(ink, white, 0.16),
      muted: mix(ink, white, 0.42),
      subtle: mix(ink, white, 0.58),
      border: mix(ink, white, 0.88),
      tint: tintOnThis,
      accentText: readableOn(bg, primary, mix(primary, ink, 0.35)),
      buttonBg: primary,
      buttonText: readableOn(primary, white, ink),
      chipBg: bgKey === "tint" ? white : mix(primary, white, 0.9),
      chipText: mix(primary, ink, 0.25),
    };
  };

  return {
    primary,
    accent,
    ink,
    canvas,
    surface,
    radius,
    buttonRadius,
    headingFont: FONT_STACKS[t.headingFont],
    bodyFont: FONT_STACKS[t.bodyFont],
    type,
    space: { compact: 20, normal: 36, spacious: 56, x: 40 },
    palette,
  };
}
