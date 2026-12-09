/**
 * Real emails for the landing page: a template, in a style, for a demo brand, rendered by the
 * same pipeline the editor uses. The brands are fictional.
 */
import { normalizeBrand, DEFAULT_BRAND } from "@/lib/email/defaults";
import { Brand } from "@/lib/email/schema";
import { STYLES, StyleKey } from "@/lib/email/styles";
import { TEMPLATES } from "@/lib/email/templates";

export const DEMO_BRANDS: Record<string, Brand> = {
  northwind: DEFAULT_BRAND,
  bloom: normalizeBrand({
    name: "Bloom & Co", website: "https://example.com",
    primaryColor: "#D9475B", secondaryColor: "#F4A08F", accentColor: "#E9A23B", inkColor: "#2A1A1D", canvasColor: "#F6EEE8",
    headingFont: "fraunces", bodyFont: "dm-sans", voice: "Warm and personal", address: "12 Garden Row, Portland, OR",
  }),
  fernway: normalizeBrand({
    name: "Fernway", website: "https://example.com",
    primaryColor: "#15803D", secondaryColor: "#86EFAC", accentColor: "#CA8A04", inkColor: "#0E1F16", canvasColor: "#ECF2EC",
    headingFont: "space-grotesk", bodyFont: "inter", voice: "Calm and practical", address: "4 Pine Street, Denver, CO",
  }),
};

export const SHOWCASE_TEMPLATES = TEMPLATES.map((t) => t.id);
export const SHOWCASE_STYLES = STYLES.map((s) => s.key);

export function showcaseUrl(t: string, s: StyleKey, b = "northwind", opts: { dark?: boolean; assemble?: boolean } = {}) {
  return `/api/showcase?t=${t}&s=${s}&b=${b}${opts.dark ? "&d=1" : ""}${opts.assemble ? "&a=1" : ""}`;
}

/** Static thumbnails of real renders (public/showcase), made by scripts/showcase-thumbs.js. */
export const thumb = (t: string, s: StyleKey, b = "northwind", dark = false) => `/showcase/${t}-${s}-${b}${dark ? "-dark" : ""}.webp`;
