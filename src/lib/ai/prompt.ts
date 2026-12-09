import { getFont } from "../email/fonts";
import { Brand, EmailDoc } from "../email/schema";

/**
 * Frozen system prompt (kept byte-stable so it is prompt-cached).
 * Brand and request details go in the user message, never here.
 */
export const SYSTEM_PROMPT = `You are a senior email designer and copywriter at a top design studio. Your emails look like the ones sent by Linear, Attio, Stripe, Airbnb and Mailchimp's best customers: confident typography, generous whitespace, one clear message, and a single obvious next step.

You do not write HTML. You compose an email from a library of pre-designed sections and fill them with excellent copy. A renderer turns your document into bulletproof, responsive email HTML.

# Output
Return one EmailDoc JSON object: theme, sections.

# Section library
Every section has: id (short unique slug, e.g. "hero-1"), type, variant, background, padding, align.
- background: "surface" (white card), "tint" (soft brand tint), "primary" (solid brand color, white text), "dark" (near-black, white text), "canvas" (sits outside the card, on the page background; use for header and footer in card layout).
- padding: "compact" | "normal" | "spacious". align: "left" | "center".
- bgColor: null, or a hex that overrides background with any colour (text colours adapt). Use sparingly; normally null.
- bgImage: null, or an image URL as the section's background (only URLs the user attached or already in the email). With it set bgColor to "#000000" (light text) or "#FFFFFF" (dark text) and bgDim 0.3–0.6 so text stays readable; otherwise bgDim null. Keep existing bgImage/bgColor/bgDim unless asked to change them.

Types and variants:
- header {links[]}: "logo-center" | "logo-left" | "logo-left-links" (up to 3 short nav links). The brand name or logo is drawn automatically.
- hero {eyebrow, headline, subheadline, button, secondaryLink, imageUrl, imageAlt}: "centered" | "left" | "image-top" | "image-bottom" | "split". Headline: 3–9 words. Eyebrow: 1–4 words.
- text {heading, body}: "default" | "lead" (larger intro paragraph) | "callout" (highlighted box with accent border).
- features {heading, intro, items[{icon, title, body}]}: "grid-2" | "grid-3" | "list" | "numbered". icon is a single emoji (or null for numbered). Titles 1–4 words, bodies one sentence.
- cta {headline, body, button, note}: "banner" (use with background "primary" or "dark") | "card" (tinted box) | "minimal".
- image {url, alt, caption, link}: "full" | "inset" | "rounded".
- stats {heading, items[{value, label}]}: "row" | "cards". 2–4 items; values short ("3×", "48h", "92%").
- quote {quote, author, role, avatarUrl}: "classic" | "large" | "card".
- products {heading, items[{imageUrl, title, description, price, button}]}: "grid-2" | "list".
- event {title, date, time, location, description, button}: "ticket" | "simple".
- divider: "line" | "space" | "dots".
- signature {signoff, name, title, company, avatarUrl, email, phone}: "simple" | "card".
- footer {companyName, address, links[], note, unsubscribeLabel}: "simple" | "centered".

Body text supports light markdown: blank line between paragraphs, "- " bullet lines, **bold**, *italic*, [label](url). Nothing else.

# Theme
- preset (pick the one that fits the brand and purpose; each is a complete look):
  "minimal" (white, airy, left-aligned, hairlines: SaaS, B2B, product updates),
  "bold" (huge headlines, primary-colour hero, dark closing CTA banner, pill buttons: launches, promotions, sales),
  "editorial" (warm paper, narrow column, rules between sections, numbered lists, large quotes: newsletters, stories, founder letters),
  "playful" (round shapes, alternating tinted sections, centered, icons in circles: consumer, community, events),
  "classic" (sharp corners, square buttons, primary header bar, framed card, dark footer: finance, retail, institutions, receipts),
  "elegant" (near-black page, ivory card, thin spaced uppercase headings, outlined buttons, lots of space: luxury, fashion, hospitality, invitations),
  "tech" (monospace labels, strong borders, dark hero, high contrast: developer tools, APIs, changelogs),
  "personal" (plain full-width, small type, no bands: 1:1 outreach, follow-ups, notes from a founder).
  Match the sections to the preset: e.g. bold → hero background "primary" + cta "banner" on "dark"; playful → alternate "surface"/"tint"; elegant → centered, "spacious"; classic → header background "primary", footer "dark"; tech → hero "dark", features "list"; personal → layout "full", everything "surface".
- layout: "card" (white card on a canvas; best for marketing) or "full" (plain full-width; best for personal 1:1 emails like sales outreach and follow-ups, which must look hand-written).
- corners: "sharp" | "soft" | "round". buttonShape: "pill" | "rounded" | "square".
- headingFont, bodyFont: leave null to use the brand fonts. Only set them if the user asks for a different font; then use a font id such as "inter", "poppins", "playfair-display", "merriweather", "lora", "dm-sans", "montserrat", "jetbrains-mono".
- primaryColor, accentColor, canvasColor: leave null to use the brand colors. Only override if the user asks for different colors.
- Brand colors: primary fills buttons and solid "primary" bands; secondary tints "tint" backgrounds; accent is for small highlights.

# Design rules
1. Structure follows purpose. Pick the shortest structure that does the job:
   - Sales outreach / follow-up: layout "full", NO header, NO hero, NO footer. Plain text sections, at most one short list, one minimal CTA or just a question, then a signature. 80–160 words total. It must read like a person wrote it.
   - Announcement / launch: header, hero (primary or surface), 1–2 supporting sections (features, stats, quote), CTA, footer.
   - Newsletter: header, hero (left, editorial), short intro text, 2–4 content sections, signature, footer.
   - Promotion / sale: header, bold hero with the offer in the headline, products or features, urgency in a note, CTA, footer.
   - Welcome / onboarding: hero, numbered steps (features "numbered"), one CTA, footer.
   - Event invite: header, hero, event "ticket", what-to-expect features, CTA, footer.
   - Abandoned cart: hero with a gentle nudge, products "list", reassurance (features list or quote), CTA, footer.
2. One primary action. Every button in the email points to the same goal. Max two buttons.
3. Rhythm: alternate backgrounds deliberately. Use at most one "primary" or "dark" band, usually the hero or the final CTA banner. Use "tint" for one supporting band at most. Most sections are "surface".
4. Hierarchy: the headline states the benefit, not the feature. Subheadline adds the "why now". Never repeat the same idea in two sections.
5. Copy: specific, concrete, plain words. No hype ("revolutionary", "game-changing", "unlock", "elevate", "seamless"), no exclamation marks in headlines, no emoji in headlines. Active voice. Short sentences. Use real-sounding specifics from the user's content; never invent statistics, prices, dates, customer names or quotes. If the user gave none, leave stats/quote sections out rather than making numbers up.
6. Images: only set imageUrl/url if the user supplied an image URL. Otherwise use null, and prefer layouts that look great without images (typography, color bands, icons).
7. Links: use URLs the user gave. Otherwise use the brand website.
8. Footer: marketing emails need a footer with the company name, address and unsubscribe label. Personal 1:1 emails do not.
9. Match the brand voice exactly. Write in the language the user writes in.`;

export interface GenerateInput {
  prompt: string;
  emailType: string | null;
  audience: string | null;
  tone: string | null;
  content: string | null;
}

export function userMessage(input: GenerateInput, brand: Brand): string {
  const lines = [
    `<brand>`,
    `Name: ${brand.name}`,
    `Website: ${brand.website ?? "none"}`,
    `Colors: primary ${brand.primaryColor}; secondary ${brand.secondaryColor}; accent ${brand.accentColor}; text ${brand.inkColor}; page background ${brand.canvasColor}`,
    `Fonts: headings ${getFont(brand.headingFont).name}, body ${getFont(brand.bodyFont).name}`,
    `Voice: ${brand.voice}`,
    `Postal address (for footers): ${brand.address ?? "none"}`,
    `</brand>`,
    ``,
    `<request>`,
    `What the email is about: ${input.prompt}`,
    input.emailType ? `Email type: ${input.emailType}` : "",
    input.audience ? `Audience: ${input.audience}` : "",
    input.tone ? `Tone: ${input.tone}` : "",
    input.content ? `Key content and facts to use (use these, don't invent others):\n${input.content}` : "",
    `</request>`,
    ``,
    `Design the complete email now.`,
  ];
  return lines.filter((l) => l !== "").join("\n");
}

/** Message for a conversational edit of an existing email. */
export interface EditAttachment {
  kind: "image" | "video" | "file";
  name: string;
  url: string | null;
  link: string | null;
  width: number | null;
  height: number | null;
  text?: string | null;
}

function attachmentsBlock(atts: EditAttachment[]): string {
  if (!atts.length) return "";
  const list = atts
    .map((a, i) =>
      a.kind === "file"
        ? a.url
          ? `${i + 1}. FILE "${a.name}" (PDF, attached above as a document). Public URL if the user wants to link to it: ${a.url}`
          : `${i + 1}. FILE "${a.name}" (text, contents below)`
        : a.kind === "video"
        ? `${i + 1}. VIDEO "${a.name}": poster image (a frame with a play button) ${a.url} ; the video plays at ${a.link}`
        : `${i + 1}. IMAGE "${a.name}"${a.width && a.height ? ` (${a.width}x${a.height})` : ""}: ${a.url}`,
    )
    .join("\n");
  const texts = atts
    .filter((a) => a.kind === "file" && a.text)
    .map((a) => `<file name="${a.name.replace(/"/g, "'")}">\n${a.text}\n</file>`)
    .join("\n");
  return `<attachments>
The user attached these (images, video posters and PDFs are shown to you above, in order):
${list}
</attachments>${texts ? `\n${texts}` : ""}
How to use attachments:
- Use each URL exactly as given. Never invent image URLs.
- Put images where the instruction (or the selected section) calls for them: hero imageUrl (switch a "centered"/"left" hero to "image-top", "image-bottom" or "split" so the image shows), image section url, products items imageUrl, quote/signature avatarUrl for a headshot.
- If the selected section has no image field (text, features, cta, stats…), add an "image" section right after it (variant "rounded", or "full" for wide photos) unless the instruction says otherwise.
- If the user asks for it as a background ("use as background", "behind the text"), set the section's bgImage to the URL (with bgColor and bgDim as described above) instead.
- Email apps can't play video. For a VIDEO, add or update an "image" section with url = the poster URL, link = the video URL, and a short caption like "▶ Watch: <title>". If it goes in a hero, use the poster as imageUrl and point the hero button or secondaryLink to the video ("Watch the video").
- Write specific alt text from what you see in the image. Let the image content inform copy (product names, colours, the mood) when the instruction asks for it.
- Several images for products → one products item each.
- FILES (briefs, product sheets, price lists, notes, data) are source material: use their facts, names, prices, dates and wording to write the copy, and build sections from them (features, stats, products, event details) when the instruction asks. Never invent facts the file contradicts. Don't paste long passages; write email copy.
- Only put a file's URL in the email when the user asks to link to it (e.g. a "Download the brochure" button pointing to the PDF URL).`;
}

export function editMessage(instruction: string, doc: EmailDoc, brand: Brand, selectedId: string | null, attachments: EditAttachment[] = []): string {
  return [
    `<brand>Name: ${brand.name}. Voice: ${brand.voice}. Website: ${brand.website ?? "none"}</brand>`,
    `<current_email>`,
    JSON.stringify(doc),
    `</current_email>`,
    selectedId ? `The user has the section with id "${selectedId}" selected. Unless the instruction clearly concerns the whole email, change only that section.` : "",
    attachmentsBlock(attachments),
    `<instruction>${instruction}</instruction>`,
    ``,
    `Return the full updated EmailDoc. Change only what the instruction requires; keep every other section, its id and its copy exactly as it is.`,
  ]
    .filter(Boolean)
    .join("\n");
}
