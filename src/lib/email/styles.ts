/**
 * Style recipes, part 2: choosing a style redesigns the email once — the theme plus each
 * section's layout variant, background, alignment and spacing. Afterwards every control
 * still works for fine-tuning. Content, brand colours and fonts are never touched.
 * (Part 1, the type scale and decoration, lives in tokens.ts RECIPES.)
 */
import { EmailDoc, Section, Theme } from "./schema";

export type StyleKey = Theme["preset"];

export const STYLES: { key: StyleKey; name: string; desc: string }[] = [
  { key: "minimal", name: "Minimal", desc: "White, airy, hairlines" },
  { key: "bold", name: "Bold", desc: "Huge type, color blocks" },
  { key: "editorial", name: "Editorial", desc: "Paper, rules, serif feel" },
  { key: "playful", name: "Playful", desc: "Round, tinted, friendly" },
  { key: "classic", name: "Classic", desc: "Structured, square, framed" },
  { key: "elegant", name: "Elegant", desc: "Dark page, spaced caps" },
  { key: "tech", name: "Tech", desc: "Mono labels, hard borders" },
  { key: "personal", name: "Personal", desc: "Like a written note" },
];

const THEMES: Record<StyleKey, Pick<Theme, "layout" | "corners" | "buttonShape">> = {
  minimal: { layout: "card", corners: "soft", buttonShape: "rounded" },
  bold: { layout: "card", corners: "round", buttonShape: "pill" },
  editorial: { layout: "card", corners: "sharp", buttonShape: "rounded" },
  playful: { layout: "card", corners: "round", buttonShape: "pill" },
  classic: { layout: "card", corners: "sharp", buttonShape: "square" },
  elegant: { layout: "card", corners: "sharp", buttonShape: "square" },
  tech: { layout: "card", corners: "sharp", buttonShape: "square" },
  personal: { layout: "full", corners: "soft", buttonShape: "rounded" },
};

const CENTERED: StyleKey[] = ["bold", "playful", "elegant"];

/** A grid that fills evenly for this many items. */
const grid = (n: number) => (n % 3 === 0 ? "grid-3" : n % 2 === 0 ? "grid-2" : "grid-3");

function restyle(s: Section, k: StyleKey, ctx: { bodyIndex: number }): Section {
  const center = CENTERED.includes(k);
  const align = center ? "center" : "left";
  const sharp = THEMES[k].corners === "sharp";

  switch (s.type) {
    case "header": {
      const hasLinks = s.links.length > 0;
      const variant =
        k === "classic" || k === "tech" || k === "minimal" ? (hasLinks ? "logo-left-links" : "logo-left")
        : k === "personal" ? "logo-left"
        : k === "bold" ? (hasLinks ? "logo-left-links" : "logo-center")
        : "logo-center";
      const background = k === "classic" ? "primary" : k === "elegant" || k === "personal" || k === "tech" ? "surface" : "canvas";
      return { ...s, variant, background, padding: "compact", align: variant === "logo-center" ? "center" : "left" };
    }
    case "hero": {
      const usesImage = s.variant === "image-top" || s.variant === "image-bottom" || s.variant === "split";
      const variant = usesImage ? s.variant : center ? "centered" : "left";
      const background = k === "bold" ? "primary" : k === "tech" ? "dark" : k === "playful" ? "tint" : "surface";
      const padding = k === "personal" ? "compact" : k === "classic" || k === "tech" ? "normal" : "spacious";
      return { ...s, variant, background, padding, align: variant === "split" ? "left" : align };
    }
    case "features": {
      const n = s.items.length;
      const variant =
        k === "editorial" ? "numbered"
        : k === "minimal" || k === "tech" || k === "personal" ? "list"
        : k === "classic" ? (n % 2 === 0 ? "grid-2" : grid(n))
        : grid(n);
      const background = k === "playful" ? (ctx.bodyIndex % 2 ? "surface" : "tint") : k === "classic" ? "tint" : "surface";
      const isGrid = variant.startsWith("grid");
      return { ...s, variant, background, padding: k === "personal" ? "compact" : k === "elegant" || k === "bold" ? "spacious" : "normal", align: isGrid && center ? "center" : "left" };
    }
    case "cta": {
      const variant = k === "bold" || k === "classic" || k === "tech" ? "banner" : k === "playful" ? "card" : "minimal";
      const background = k === "bold" || k === "tech" ? "dark" : k === "classic" ? "primary" : "surface";
      return { ...s, variant, background, padding: k === "personal" ? "compact" : "spacious", align: k === "minimal" || k === "personal" || k === "tech" || k === "editorial" ? "left" : "center" };
    }
    case "stats": {
      const variant = k === "bold" || k === "playful" || k === "classic" || k === "tech" ? "cards" : "row";
      return { ...s, variant, background: k === "playful" ? (ctx.bodyIndex % 2 ? "surface" : "tint") : "surface", align: center ? "center" : "left" };
    }
    case "quote": {
      const variant = k === "editorial" || k === "elegant" || k === "bold" ? "large" : k === "playful" || k === "classic" ? "card" : "classic";
      return { ...s, variant, background: k === "playful" ? (ctx.bodyIndex % 2 ? "surface" : "tint") : "surface", align: variant === "large" ? "center" : "left" };
    }
    case "text":
      return { ...s, background: k === "playful" && s.variant !== "callout" ? (ctx.bodyIndex % 2 ? "surface" : "tint") : "surface", padding: k === "personal" ? "compact" : s.padding };
    case "image":
      return { ...s, variant: s.variant === "full" ? "full" : sharp ? "inset" : "rounded", background: "surface" };
    case "products":
      return { ...s, background: "surface", align: center ? "center" : "left" };
    case "event":
      return { ...s, variant: k === "personal" || k === "minimal" ? "simple" : "ticket", background: k === "playful" ? "tint" : "surface" };
    case "divider":
      return { ...s, variant: k === "playful" || k === "elegant" ? "dots" : k === "personal" ? "space" : "line", background: "surface" };
    case "signature":
      return { ...s, variant: k === "personal" ? "simple" : "card", background: "surface" };
    case "footer": {
      const background = k === "classic" ? "dark" : k === "personal" ? "surface" : "canvas";
      const centered = center || k === "editorial";
      return { ...s, variant: centered ? "centered" : "simple", background, align: centered ? "center" : "left" };
    }
  }
}

export function applyStyle(doc: EmailDoc, k: StyleKey): EmailDoc {
  let bodyIndex = 0;
  const sections = doc.sections.map((s) => {
    const out = restyle(s, k, { bodyIndex });
    if (s.type !== "header" && s.type !== "footer" && s.type !== "divider") bodyIndex++;
    return out;
  });
  return { theme: { ...doc.theme, preset: k, ...THEMES[k] }, sections };
}
