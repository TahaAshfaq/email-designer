import { z } from "zod";

/**
 * The email document: the single source of truth the AI writes and the editor edits.
 * It never contains HTML. A renderer turns it into email-safe HTML.
 *
 * Every field is required-but-nullable (no optional keys) so the same schema can be
 * used as a strict structured-output format for Claude.
 */

const nstr = () => z.string().nullable();

export const Link = z.object({ label: z.string(), url: z.string() });
export type Link = z.infer<typeof Link>;

export const SectionBackground = z.enum(["surface", "tint", "primary", "dark", "canvas"]);
export const SectionPadding = z.enum(["compact", "normal", "spacious"]);
export const Align = z.enum(["left", "center"]);

const common = {
  id: z.string(),
  background: SectionBackground,
  padding: SectionPadding,
  align: Align,
  /** A custom background colour (hex) overriding `background`; text colours follow it. */
  bgColor: nstr(),
  /** A background image URL drawn over the colour (the colour shows where images are blocked). */
  bgImage: nstr(),
  /** Overlay over the background image, 0–0.9, in the background colour (keeps text readable). */
  bgDim: z.number().nullable(),
};

export const HeaderSection = z.object({
  type: z.literal("header"),
  variant: z.enum(["logo-center", "logo-left", "logo-left-links"]),
  ...common,
  links: z.array(Link),
});

export const HeroSection = z.object({
  type: z.literal("hero"),
  variant: z.enum(["centered", "left", "image-top", "image-bottom", "split"]),
  ...common,
  eyebrow: nstr(),
  headline: z.string(),
  subheadline: nstr(),
  button: Link.nullable(),
  secondaryLink: Link.nullable(),
  imageUrl: nstr(),
  imageAlt: nstr(),
});

export const TextSection = z.object({
  type: z.literal("text"),
  variant: z.enum(["default", "lead", "callout", "image-left", "image-right"]),
  ...common,
  heading: nstr(),
  body: z.string(),
  /** Image beside the text in the "image-left" / "image-right" layouts. */
  imageUrl: nstr(),
  imageAlt: nstr(),
  /** How lists ("- " lines) in the body are marked. null = bullets. */
  listStyle: z.enum(["bullets", "numbers", "checks", "icons"]).nullable(),
});

export const FeatureItem = z.object({ icon: nstr(), title: z.string(), body: z.string() });
export const FeaturesSection = z.object({
  type: z.literal("features"),
  variant: z.enum(["grid-2", "grid-3", "list", "numbered"]),
  ...common,
  heading: nstr(),
  intro: nstr(),
  items: z.array(FeatureItem),
});

export const CtaSection = z.object({
  type: z.literal("cta"),
  variant: z.enum(["banner", "card", "minimal"]),
  ...common,
  headline: z.string(),
  body: nstr(),
  button: Link,
  note: nstr(),
});

export const ImageSection = z.object({
  type: z.literal("image"),
  variant: z.enum(["full", "inset", "rounded"]),
  ...common,
  url: nstr(),
  alt: z.string(),
  caption: nstr(),
  link: nstr(),
});

export const StatItem = z.object({ value: z.string(), label: z.string() });
export const StatsSection = z.object({
  type: z.literal("stats"),
  variant: z.enum(["row", "cards"]),
  ...common,
  heading: nstr(),
  items: z.array(StatItem),
});

export const QuoteSection = z.object({
  type: z.literal("quote"),
  variant: z.enum(["classic", "large", "card"]),
  ...common,
  quote: z.string(),
  author: z.string(),
  role: nstr(),
  avatarUrl: nstr(),
});

export const ProductItem = z.object({
  imageUrl: nstr(),
  title: z.string(),
  description: nstr(),
  price: nstr(),
  button: Link.nullable(),
});
export const ProductsSection = z.object({
  type: z.literal("products"),
  variant: z.enum(["grid-2", "list"]),
  ...common,
  heading: nstr(),
  items: z.array(ProductItem),
});

export const EventSection = z.object({
  type: z.literal("event"),
  variant: z.enum(["ticket", "simple"]),
  ...common,
  title: z.string(),
  date: z.string(),
  time: nstr(),
  location: nstr(),
  description: nstr(),
  button: Link.nullable(),
});

export const DividerSection = z.object({
  type: z.literal("divider"),
  variant: z.enum(["line", "space", "dots"]),
  ...common,
});

export const SignatureSection = z.object({
  type: z.literal("signature"),
  variant: z.enum(["simple", "card"]),
  ...common,
  signoff: z.string(),
  name: z.string(),
  title: nstr(),
  company: nstr(),
  avatarUrl: nstr(),
  email: nstr(),
  phone: nstr(),
});

export const FooterSection = z.object({
  type: z.literal("footer"),
  variant: z.enum(["simple", "centered"]),
  ...common,
  companyName: z.string(),
  address: nstr(),
  links: z.array(Link),
  note: nstr(),
  unsubscribeLabel: nstr(),
});

export const Section = z.discriminatedUnion("type", [
  HeaderSection,
  HeroSection,
  TextSection,
  FeaturesSection,
  CtaSection,
  ImageSection,
  StatsSection,
  QuoteSection,
  ProductsSection,
  EventSection,
  DividerSection,
  SignatureSection,
  FooterSection,
]);

export const StylePreset = z.enum(["minimal", "bold", "editorial", "playful", "classic", "elegant", "tech", "personal"]);
export const Layout = z.enum(["card", "full"]);
export const Corners = z.enum(["sharp", "soft", "round"]);
export const ButtonShape = z.enum(["pill", "rounded", "square"]);
/** A font id from src/lib/email/fonts.ts (e.g. "inter", "playfair-display"). */
export const FontId = z.string();

export const Theme = z.object({
  preset: StylePreset,
  layout: Layout,
  corners: Corners,
  buttonShape: ButtonShape,
  /** Font ids for this email only; null means use the brand fonts. */
  headingFont: nstr(),
  bodyFont: nstr(),
  /** Overrides for this email only; null means use the brand value. */
  primaryColor: nstr(),
  accentColor: nstr(),
  canvasColor: nstr(),
});

export const EmailDoc = z.object({
  theme: Theme,
  sections: z.array(Section),
});

export type SectionBackground = z.infer<typeof SectionBackground>;
export type SectionPadding = z.infer<typeof SectionPadding>;
export type Section = z.infer<typeof Section>;
export type SectionType = Section["type"];
export type Theme = z.infer<typeof Theme>;
export type EmailDoc = z.infer<typeof EmailDoc>;
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;

/** Brand identity, set once and reused for every email. */
/** Colour tokens. The same five names exist for light and dark mode. */
export const ColorTokens = z.object({
  primaryColor: z.string(),
  secondaryColor: z.string(),
  accentColor: z.string(),
  canvasColor: z.string(),
  inkColor: z.string(),
});
export type ColorTokens = z.infer<typeof ColorTokens>;

/** Brand identity, set once and reused for every email. */
/** A brand gradient: angle in degrees and 2–3 colour stops. */
export const Gradient = z.object({ angle: z.number(), stops: z.array(z.string()).min(2).max(3) });
export type Gradient = z.infer<typeof Gradient>;

export const Brand = z.object({
  name: z.string(),
  logoUrl: nstr(),
  website: nstr(),
  primaryColor: z.string(),
  /** Optional: many brands have no secondary or accent colour. null = not part of the brand. */
  secondaryColor: nstr(),
  accentColor: nstr(),
  /** Optional gradient version of the primary, for buttons and brand bands. */
  gradient: Gradient.nullable(),
  inkColor: z.string(),
  canvasColor: z.string(),
  /** Whether the brand has set up dark mode colours. Off by default. */
  darkEnabled: z.boolean(),
  /** Dark mode colours, plus the card colour emails sit on in dark mode. */
  dark: ColorTokens.extend({ surfaceColor: z.string() }),
  headingFont: FontId,
  bodyFont: FontId,
  /** Optional font for buttons; null means buttons use the body font. */
  buttonFont: nstr(),
  voice: z.string(),
  address: nstr(),
});
export type Brand = z.infer<typeof Brand>;

export const SECTION_VARIANTS: { [K in SectionType]: readonly string[] } = {
  header: HeaderSection.shape.variant.options,
  hero: HeroSection.shape.variant.options,
  text: TextSection.shape.variant.options,
  features: FeaturesSection.shape.variant.options,
  cta: CtaSection.shape.variant.options,
  image: ImageSection.shape.variant.options,
  stats: StatsSection.shape.variant.options,
  quote: QuoteSection.shape.variant.options,
  products: ProductsSection.shape.variant.options,
  event: EventSection.shape.variant.options,
  divider: DividerSection.shape.variant.options,
  signature: SignatureSection.shape.variant.options,
  footer: FooterSection.shape.variant.options,
};
