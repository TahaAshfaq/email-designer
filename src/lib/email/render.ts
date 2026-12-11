/**
 * EmailDoc -> MJML. MJML is then compiled (server-side) into table-based, inline-styled
 * HTML that renders in Gmail, Apple Mail and Outlook.
 *
 * With `editable: true` the output also carries data attributes the editor canvas uses for
 * click-to-select and inline text editing. Those are never present in exported HTML.
 */
import { Brand, EmailDoc, Link, Section, SectionOf } from "./schema";
import { getFont, googleFontsUrl } from "./fonts";
import { Palette, Tokens, makeTokens, mix } from "./tokens";

export interface RenderOptions {
  editable?: boolean;
  /** Render with the brand's dark mode colours (editor preview). */
  dark?: boolean;
}

interface Ctx {
  t: Tokens;
  brand: Brand;
  doc: EmailDoc;
  editable: boolean;
}

interface Row {
  /** Inner content of the mj-section: mj-column / mj-group elements. */
  body: string;
  /** Horizontal padding for this row (defaults to the token gutter). */
  padX?: number;
  /** Space above this row when it is not the first row of the section. */
  gapTop?: number;
}

// ---------- escaping & inline text ----------

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
const attr = esc;

function safeUrl(u: string | null | undefined): string {
  const url = (u ?? "").trim();
  if (!url) return "#";
  if (/^(https?:|mailto:|tel:|#|\{\{)/i.test(url)) return url;
  if (/^[\w.-]+\.[a-z]{2,}/i.test(url)) return "https://" + url;
  return "#";
}

function rgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(2)})`;
}

function inline(s: string, linkColor: string): string {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) =>
      `<a href="${attr(safeUrl(url.replace(/&amp;/g, "&")))}" style="color:${linkColor};text-decoration:underline;text-underline-offset:2px;">${label}</a>`,
    );
}

export type ListStyle = "bullets" | "numbers" | "checks" | "icons";

/** A leading emoji (or symbol) on a list item, used as its icon. */
const LEAD_ICON = /^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*|[✓✔→★●◆])\s*/u;

/**
 * A styled list (numbers, checks or icons) as a table, so it holds up in email apps.
 * Markers are tagged for the editor: data-aed-skip (decoration) or data-aed-prefix (the icon,
 * which is part of the item's text) so in-place edits convert back to "- " lines.
 */
function styledList(items: string[], style: ListStyle, p: Palette, mb: number, radius: number): string {
  const rows = items.map((raw, i) => {
    let text = raw;
    let marker: string;
    let tag = "data-aed-skip";
    // Icon chips are a little larger so the emoji reads.
    const size = style === "icons" ? 30 : 24;
    const box = (content: string, bg: string, fg: string, r: string) =>
      `<div style="width:${size}px;height:${size}px;line-height:${size}px;border-radius:${r};background:${bg};color:${fg};text-align:center;font-size:${style === "icons" ? 16 : 12}px;font-weight:700;">${content}</div>`;
    if (style === "numbers") marker = box(String(i + 1), p.accentFill, p.onAccent, "50%");
    else if (style === "checks") marker = box("&#10003;", p.chipBg, p.chipText, radius >= 12 ? "50%" : "6px");
    else {
      const m = raw.match(LEAD_ICON);
      const icon = m ? m[1]! : "•";
      if (m) { text = raw.slice(m[0].length); tag = `data-aed-prefix="${attr(icon)}"`; }
      marker = box(esc(icon), p.chipBg, p.chipText, radius >= 12 ? "50%" : "8px");
    }
    const last = i === items.length - 1;
    return `<tr data-aed-li="1"><td valign="top" contenteditable="false" ${tag} style="width:${size}px;padding:0 12px ${last ? 0 : 10}px 0;">${marker}</td><td valign="top" style="padding:${style === "icons" ? 4 : 1}px 0 ${last ? 0 : 10}px 0;">${inline(text, p.accentText)}</td></tr>`;
  });
  return `<table role="presentation" data-aed-list="1" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 ${mb}px;">${rows.join("")}</table>`;
}

/** Markdown-lite: paragraphs, line breaks, "- " or "1. " lists, **bold**, *italic*, [links](url). */
function md(text: string, p: Palette, gap = 14, list?: { style: ListStyle | null; radius: number }): string {
  const paras = text.trim().split(/\n\s*\n/);
  return paras
    .map((para, i) => {
      const lines = para.split("\n");
      const mb = i === paras.length - 1 ? 0 : gap;
      const bullet = /^\s*(?:[-•*]|\d+[.)])\s+/;
      if (lines.every((l) => bullet.test(l))) {
        const raw = lines.map((l) => l.replace(bullet, ""));
        const numbered = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
        const style = list?.style ?? (numbered ? "numbers" : null);
        if (style && style !== "bullets") return styledList(raw, style, p, mb, list?.radius ?? 8);
        const items = raw.map((t) => `<li style="margin:0 0 6px;padding-left:2px;">${inline(t, p.accentText)}</li>`).join("");
        return `<ul style="margin:0 0 ${mb}px;padding-left:20px;">${items}</ul>`;
      }
      return `<p style="margin:0 0 ${mb}px;">${lines.map((l) => inline(l, p.accentText)).join("<br/>")}</p>`;
    })
    .join("");
}

/** Wrap a text value so the editor can edit it in place. */
function ed(ctx: Ctx, path: string, value: string, html?: string): string {
  const rendered = html ?? esc(value);
  if (!ctx.editable) return rendered;
  const ml = html !== undefined;
  const tag = ml ? "div" : "span";
  const raw = ml ? ` data-aed-raw="${attr(value)}"` : "";
  return `<${tag} class="aed-edit" data-aed-path="${attr(path)}"${raw}>${rendered}</${tag}>`;
}

// ---------- building blocks ----------

function text(content: string, a: Record<string, string | number | undefined>): string {
  const attrs = Object.entries(a)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${k}="${attr(String(v))}"`)
    .join(" ");
  return `<mj-text ${attrs}>${content}</mj-text>`;
}

function headingText(ctx: Ctx, p: Palette, path: string, value: string, level: 1 | 2 | 3, align: string, extra: { pb?: number; size?: number } = {}) {
  const ty = ctx.t.type;
  const size = extra.size ?? (level === 1 ? ty.h1 : level === 2 ? ty.h2 : ty.h3);
  const weight = level === 1 ? ty.h1Weight : level === 2 ? ty.h2Weight : 650;
  const tracking = level === 1 ? ty.h1Tracking : level === 2 ? ty.h2Tracking : "-0.01em";
  const line = level === 1 ? ty.h1Line : level === 2 ? 1.2 : 1.35;
  const cls = level === 1 ? "aed-h1" : level === 2 ? "aed-h2" : "";
  return text(`<span class="${cls}">${ed(ctx, path, value)}</span>`, {
    align,
    color: p.heading,
    "font-family": ctx.t.headingFont,
    "font-size": `${size}px`,
    "font-weight": String(weight),
    "line-height": String(line),
    "letter-spacing": tracking,
    "text-transform": level < 3 && ty.headingCase === "uppercase" ? "uppercase" : undefined,
    padding: `0 0 ${extra.pb ?? (level === 1 ? 16 : 10)}px 0`,
  });
}

function bodyText(ctx: Ctx, p: Palette, path: string, value: string, align: string, opts: { size?: number; color?: string; pb?: number; listStyle?: ListStyle | null } = {}) {
  return text(ed(ctx, path, value, md(value, p, 14, { style: opts.listStyle ?? null, radius: ctx.t.radius })), {
    align,
    color: opts.color ?? p.text,
    "font-family": ctx.t.bodyFont,
    "font-size": `${opts.size ?? ctx.t.type.body}px`,
    "line-height": String(ctx.t.type.bodyLine),
    padding: `0 0 ${opts.pb ?? 0}px 0`,
  });
}

function eyebrow(ctx: Ctx, p: Palette, path: string, value: string, align: string) {
  const ty = ctx.t.type;
  const label = ed(ctx, path, value);
  const st = ty.eyebrowStyle;
  const base = {
    align,
    color: p.accentInk,
    "font-family": ctx.t.bodyFont,
    "font-size": "12px",
    "font-weight": "700",
    "letter-spacing": ty.eyebrowTracking,
    "text-transform": ty.eyebrowCase,
    padding: "0 0 14px 0",
  };
  if (st === "pill")
    return text(`<span style="display:inline-block;padding:6px 12px;border-radius:999px;background:${p.accentFill};color:${p.onAccent};">${label}</span>`, { ...base, color: p.onAccent });
  if (st === "bar")
    return text(`<span style="display:inline-block;border-left:3px solid ${p.accentFill};padding:1px 0 1px 10px;">${label}</span>`, { ...base, color: p.heading });
  if (st === "mono")
    return text(`<span style="display:inline-block;padding:5px 9px;border:1px solid ${p.heading};">${label}</span>`, { ...base, color: p.heading, "font-family": ctx.t.monoFont, "font-weight": "600", "font-size": "11px", padding: "0 0 18px 0" });
  if (st === "rule") {
    const line = `<span style="display:inline-block;width:26px;height:0;border-top:1px solid ${p.accentInk};vertical-align:middle;"></span>`;
    return text(`${align === "center" ? line + "&nbsp;&nbsp;&nbsp;" : ""}${label}&nbsp;&nbsp;&nbsp;${line}`, { ...base, "font-size": "11px", "font-weight": "500", padding: "0 0 20px 0" });
  }
  if (st === "plain")
    return text(label, { ...base, "font-size": "15px", "font-weight": "600", "letter-spacing": "0", padding: "0 0 8px 0" });
  return text(label, base);
}

/**
 * A link's label, editable in place. In the editor it also carries the link's path and URL,
 * so clicking it opens the link popup inside the email. `required` links can't be removed.
 */
function linkLabel(ctx: Ctx, path: string, link: Link, required = false): string {
  const label = ed(ctx, `${path}.label`, link.label);
  if (!ctx.editable) return label;
  return `<span data-aed-link="${attr(path)}" data-aed-url="${attr(link.url)}" data-aed-req="${required ? 1 : 0}">${label}</span>`;
}

function button(ctx: Ctx, p: Palette, path: string, link: Link, align: string, opts: { size?: "md" | "sm"; pt?: number; required?: boolean } = {}) {
  const st = ctx.t.style;
  const sm = (opts.size ?? st.buttonSize) === "sm";
  const upper = st.buttonCase === "uppercase";
  const outline = st.button === "outline";
  // Outlined buttons draw a line in the heading colour; filled ones use the palette's button colours.
  const colors = outline
    ? `background-color="transparent" color="${p.heading}" border="1px solid ${p.heading}"`
    : `background-color="${p.buttonBg}" color="${p.buttonText}"`;
  const typeAttrs = upper
    ? `font-size="${sm ? 12 : 13}px" letter-spacing="${outline ? "0.18em" : "0.08em"}" text-transform="uppercase" font-weight="${outline ? 500 : 700}"`
    : `font-size="${sm ? 14 : 15}px" font-weight="600"`;
  const pad = outline ? (sm ? "11px 22px" : "15px 32px") : sm ? "10px 18px" : "14px 26px";
  // Brand gradient on filled primary buttons (solid primary stays as the fallback).
  const grad = !outline && ctx.t.gradient && p.buttonBg === ctx.t.primary ? ` css-class="aed-gbtn"` : "";
  return `<mj-button href="${attr(safeUrl(link.url))}" align="${align}" ${colors}${grad} border-radius="${ctx.t.buttonRadius}" font-family="${attr(ctx.t.buttonFont)}" ${typeAttrs} inner-padding="${pad}" padding="${opts.pt ?? 8}px 0 0 0">${linkLabel(ctx, path, link, opts.required)}</mj-button>`;
}

function textLink(ctx: Ctx, p: Palette, path: string, link: Link, align: string, pt = 14) {
  return text(
    `<a href="${attr(safeUrl(link.url))}" style="color:${p.accentText};text-decoration:none;font-weight:600;">${linkLabel(ctx, path, link)} &rarr;</a>`,
    { align, "font-family": ctx.t.bodyFont, "font-size": "15px", padding: `${pt}px 0 0 0` },
  );
}

function image(ctx: Ctx, p: Palette, path: string, url: string | null, alt: string, opts: { radius?: number; height?: number; href?: string | null; hrefPath?: string; pad?: string } = {}) {
  const radius = opts.radius ?? ctx.t.radius;
  // In the editor, images carry their paths so clicking one opens the image popup in the email.
  const imgData = ctx.editable
    ? ` data-aed-image="${attr(path)}" data-aed-url="${attr(url ?? "")}"` +
      (opts.hrefPath ? ` data-aed-href="${attr(opts.hrefPath)}" data-aed-hrefval="${attr(opts.href ?? "")}"` : "")
    : "";
  if (!url) {
    if (!ctx.editable) return "";
    const h = opts.height ?? 240;
    return text(
      `<div class="aed-ph"${imgData} style="height:${h}px;line-height:${h}px;border-radius:${radius}px;background:${p.tint};border:1.5px dashed ${p.border};color:${p.subtle};font-size:14px;font-weight:500;text-align:center;">＋ Add image</div>`,
      { padding: opts.pad ?? "0" },
    );
  }
  if (ctx.editable) {
    return text(
      `<img class="aed-img" src="${attr(url)}" alt="${attr(alt)}"${imgData} style="display:block;width:100%;height:auto;border:0;border-radius:${radius}px;cursor:pointer;" />`,
      { padding: opts.pad ?? "0" },
    );
  }
  const href = opts.href ? ` href="${attr(safeUrl(opts.href))}"` : "";
  const edAttr = "";
  return `<mj-image src="${attr(url)}" alt="${attr(alt)}"${href} border-radius="${radius}px" padding="${opts.pad ?? "0"}"${edAttr}></mj-image>`;
}

function chip(content: string, p: Palette, ctx: Ctx, size = 40) {
  const shape = ctx.t.style.chip;
  if (shape === "outline") {
    const r = ctx.t.radius === 0 ? 0 : size / 2;
    const s = size - 2;
    return `<div style="width:${s}px;height:${s}px;line-height:${s}px;text-align:center;border-radius:${r}px;border:1px solid ${p.heading};color:${p.heading};font-size:${Math.round(size * 0.44)}px;font-weight:600;">${content}</div>`;
  }
  const r = shape === "circle" ? size / 2 : shape === "square" ? 0 : ctx.t.radius >= 16 ? size / 2 : Math.max(8, Math.round(ctx.t.radius * 0.9));
  return `<div style="width:${size}px;height:${size}px;line-height:${size}px;text-align:center;border-radius:${r}px;background:${p.chipBg};color:${p.chipText};font-size:${Math.round(size * 0.48)}px;font-weight:700;">${content}</div>`;
}

/** Step numbers for numbered lists, shaped by the style. */
function stepMarker(ctx: Ctx, p: Palette, i: number): string {
  const preset = ctx.doc.theme.preset;
  const n = i + 1;
  if (preset === "editorial")
    return `<div style="font-family:${attr(ctx.t.headingFont)};font-size:26px;line-height:32px;color:${p.accentInk};">${String(n).padStart(2, "0")}</div>`;
  if (preset === "tech")
    return `<div style="width:32px;height:30px;line-height:30px;border:1px solid ${p.heading};color:${p.heading};text-align:center;font-family:${attr(ctx.t.monoFont)};font-weight:600;font-size:13px;">${String(n).padStart(2, "0")}</div>`;
  if (ctx.t.style.chip === "outline")
    return `<div style="width:30px;height:30px;line-height:30px;border-radius:50%;border:1px solid ${p.heading};color:${p.heading};text-align:center;font-size:13px;">${n}</div>`;
  const r = ctx.t.style.chip === "square" ? 0 : 16;
  return `<div style="width:32px;height:32px;line-height:32px;border-radius:${r}px;background:${p.accentFill};color:${p.onAccent};text-align:center;font-weight:700;font-size:14px;">${n}</div>`;
}

/** Small labels (stats, event details): monospace in the Tech style. */
const boxBorder = (ctx: Ctx, p: Palette, key = "border") => {
  const st = ctx.t.style;
  if (!st.cardBorder) return "";
  return ` ${key}="${st.cardBorderStrong ? `1.5px solid ${p.heading}` : `1px solid ${p.border}`}"`;
};
const labelFont = (ctx: Ctx) => (ctx.doc.theme.preset === "tech" ? `font-family:${attr(ctx.t.monoFont)};` : "");

function initials(name: string) {
  return esc(name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "•");
}

function avatar(ctx: Ctx, p: Palette, name: string, url: string | null, size = 44, path?: string) {
  const d = ctx.editable && path ? ` data-aed-image="${attr(path)}" data-aed-url="${attr(url ?? "")}"` : "";
  if (url) return `<img${d} src="${attr(url)}" width="${size}" height="${size}" alt="${attr(name)}" style="display:block;width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;" />`;
  return `<div${d} style="width:${size}px;height:${size}px;line-height:${size}px;border-radius:50%;background:${ctx.t.primary};color:${p.buttonText === "#FFFFFF" ? "#FFFFFF" : "#FFFFFF"};text-align:center;font-weight:700;font-size:${Math.round(size * 0.36)}px;font-family:${attr(ctx.t.bodyFont)};">${initials(name)}</div>`;
}

const col = (inner: string, a = "") => `<mj-column ${a}>${inner}</mj-column>`;

/** Padding for column i of n so every column's inner width is equal (gutter g between them). */
function gutter(i: number, n: number, g = 20): string {
  const left = Math.round((g * i) / n);
  const right = Math.round((g * (n - 1 - i)) / n);
  return `padding="0 ${right}px 0 ${left}px" css-class="aed-gcol"`;
}

// ---------- sections ----------

type R<T extends Section["type"]> = (s: SectionOf<T>, ctx: Ctx, p: Palette) => Row[];

const header: R<"header"> = (s, ctx, p) => {
  const b = ctx.brand;
  const mark = b.logoUrl
    ? `<img src="${attr(b.logoUrl)}" alt="${attr(b.name)}" height="28" style="display:inline-block;height:28px;width:auto;border:0;" />`
    : `<span style="display:inline-block;width:12px;height:12px;border-radius:${ctx.t.radius >= 16 ? 6 : 3}px;background:${ctx.t.primary};margin-right:8px;vertical-align:-1px;"></span><span style="font-family:${attr(ctx.t.headingFont)};font-size:19px;font-weight:750;letter-spacing:-0.02em;color:${p.heading};">${esc(b.name)}</span>`;
  const align = s.variant === "logo-center" ? "center" : "left";
  const logo = text(`<span style="white-space:nowrap;">${mark}</span>`, { align, padding: "0", "line-height": "28px" });
  if (s.variant === "logo-left-links" && s.links.length) {
    const links = s.links
      .map((l, i) => `<a href="${attr(safeUrl(l.url))}" style="color:${p.muted};text-decoration:none;margin-left:18px;">${linkLabel(ctx, `${s.id}.links.${i}`, l)}</a>`)
      .join("");
    return [{
      body: `<mj-group>${col(logo, 'width="40%" vertical-align="middle"')}${col(
        text(links, { align: "right", "font-family": ctx.t.bodyFont, "font-size": "14px", "font-weight": "500", padding: "0", "line-height": "28px" }),
        'width="60%" vertical-align="middle"',
      )}</mj-group>`,
    }];
  }
  return [{ body: col(logo) }];
};

const hero: R<"hero"> = (s, ctx, p) => {
  const align = s.variant === "centered" ? "center" : s.variant === "left" || s.variant === "split" ? "left" : s.align;
  const parts: string[] = [];
  if (s.eyebrow) parts.push(eyebrow(ctx, p, `${s.id}.eyebrow`, s.eyebrow, align));
  parts.push(headingText(ctx, p, `${s.id}.headline`, s.headline, 1, align));
  if (s.subheadline) parts.push(bodyText(ctx, p, `${s.id}.subheadline`, s.subheadline, align, { size: ctx.t.type.lead, color: p.muted }));
  if (s.button) parts.push(button(ctx, p, `${s.id}.button`, s.button, align, { pt: 26 }));
  if (s.secondaryLink) parts.push(textLink(ctx, p, `${s.id}.secondaryLink`, s.secondaryLink, align, s.button ? 14 : 22));

  const img = (pad?: string) => image(ctx, p, s.id + ".imageUrl", s.imageUrl, s.imageAlt ?? s.headline, { height: 260, pad });
  const copy = parts.join("");

  if (s.variant === "split") {
    const im = img();
    return [{
      body: `${col(copy, 'width="55%" vertical-align="middle" padding="0 24px 0 0" css-class="aed-gcol"')}${col(im || "", 'width="45%" vertical-align="middle" css-class="aed-gcol"')}`,
    }];
  }
  if (s.variant === "image-top") {
    const im = img();
    return [...(im ? [{ body: col(im) }] : []), { body: col(copy), gapTop: 32 }];
  }
  if (s.variant === "image-bottom") {
    const im = img();
    return [{ body: col(copy) }, ...(im ? [{ body: col(im), gapTop: 36 }] : [])];
  }
  return [{ body: col(copy) }];
};

const textSection: R<"text"> = (s, ctx, p) => {
  const align = s.align;
  const head = s.heading ? headingText(ctx, p, `${s.id}.heading`, s.heading, 2, align, { pb: 12 }) : "";
  if (s.variant === "image-left" || s.variant === "image-right") {
    // Image and text side by side (stacked on phones, image first).
    const im = image(ctx, p, `${s.id}.imageUrl`, s.imageUrl, s.imageAlt ?? s.heading ?? "", { height: 220 });
    const copy = head + bodyText(ctx, p, `${s.id}.body`, s.body, align, { listStyle: s.listStyle });
    const left = s.variant === "image-left";
    const imCol = col(im || "", `width="42%" vertical-align="middle" padding="${left ? "0 14px 0 0" : "0 0 0 14px"}" css-class="aed-gcol"`);
    const txCol = col(copy, `width="58%" vertical-align="middle" padding="${left ? "0 0 0 14px" : "0 14px 0 0"}" css-class="aed-gcol"`);
    return [{ body: left ? imCol + txCol : txCol + imCol }];
  }
  if (s.variant === "callout") {
    const inner = `${s.heading ? `<div style="font-family:${attr(ctx.t.headingFont)};font-size:17px;font-weight:650;color:${p.heading};margin:0 0 8px;">${ed(ctx, `${s.id}.heading`, s.heading)}</div>` : ""}${ed(ctx, `${s.id}.body`, s.body, md(s.body, p, 10, { style: s.listStyle, radius: ctx.t.radius }))}`;
    return [{
      body: col(
        text(
          `<div style="border-left:3px solid ${ctx.t.primary};background:${p.tint};border-radius:${Math.min(ctx.t.radius, 12)}px;padding:20px 22px;">${inner}</div>`,
          { align, color: p.text, "font-family": ctx.t.bodyFont, "font-size": `${ctx.t.type.body}px`, "line-height": String(ctx.t.type.bodyLine), padding: "0" },
        ),
      ),
    }];
  }
  const size = s.variant === "lead" ? ctx.t.type.lead : ctx.t.type.body;
  return [{ body: col(head + bodyText(ctx, p, `${s.id}.body`, s.body, align, { size, color: s.variant === "lead" ? p.heading : p.text, listStyle: s.listStyle })) }];
};

const features: R<"features"> = (s, ctx, p) => {
  const rows: Row[] = [];
  const align = s.align;
  if (s.heading || s.intro) {
    rows.push({
      body: col(
        (s.heading ? headingText(ctx, p, `${s.id}.heading`, s.heading, 2, align, { pb: s.intro ? 10 : 0 }) : "") +
          (s.intro ? bodyText(ctx, p, `${s.id}.intro`, s.intro, align, { color: p.muted }) : ""),
      ),
    });
  }
  const item = (i: number) => s.items[i]!;
  const titleHtml = (i: number) =>
    `<div style="font-family:${attr(ctx.t.headingFont)};font-size:${ctx.t.type.h3}px;font-weight:650;letter-spacing:-0.01em;color:${p.heading};margin:0 0 6px;">${ed(ctx, `${s.id}.items.${i}.title`, item(i).title)}</div>`;
  const bodyHtml = (i: number) =>
    `<div style="font-size:15px;line-height:1.6;color:${p.muted};">${ed(ctx, `${s.id}.items.${i}.body`, item(i).body, inline(item(i).body, p.accentText))}</div>`;

  if (s.variant === "list" || s.variant === "numbered") {
    const html = s.items
      .map((it, i) => {
        const marker =
          s.variant === "numbered"
            ? stepMarker(ctx, p, i)
            : chip(it.icon ? ed(ctx, `${s.id}.items.${i}.icon`, it.icon) : "✓", p, ctx, 36);
        const last = i === s.items.length - 1;
        return `<tr><td valign="top" style="padding:0 16px ${last ? 0 : 22}px 0;width:40px;">${marker}</td><td valign="top" style="padding:${s.variant === "numbered" ? 5 : 7}px 0 ${last ? 0 : 22}px 0;">${titleHtml(i)}${bodyHtml(i)}</td></tr>`;
      })
      .join("");
    rows.push({
      body: col(text(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">${html}</table>`, { padding: "0", "font-family": ctx.t.bodyFont })),
      gapTop: 26,
    });
    return rows;
  }

  const per = s.variant === "grid-2" ? 2 : 3;
  for (let r = 0; r < s.items.length; r += per) {
    const cols = s.items.slice(r, r + per).map((it, k) => {
      const i = r + k;
      const icon = it.icon ? `<div style="margin:0 0 14px;${align === "center" ? "display:inline-block;" : ""}">${chip(ed(ctx, `${s.id}.items.${i}.icon`, it.icon), p, ctx)}</div>` : "";
      return col(
        text(icon + titleHtml(i) + bodyHtml(i), { align, padding: "0", "font-family": ctx.t.bodyFont }),
        `width="${Math.floor(100 / per)}%" ${gutter(k, per, 24)}`,
      );
    });
    rows.push({ body: cols.join(""), gapTop: r === 0 ? 28 : 28 });
  }
  return rows;
};

const cta: R<"cta"> = (s, ctx, p) => {
  const align = s.align;
  const inner = (pp: Palette) =>
    headingText(ctx, pp, `${s.id}.headline`, s.headline, 2, align, { pb: s.body ? 10 : 6, size: s.variant === "banner" ? ctx.t.type.h2 + 4 : undefined }) +
    (s.body ? bodyText(ctx, pp, `${s.id}.body`, s.body, align, { color: pp.muted }) : "") +
    button(ctx, pp, `${s.id}.button`, s.button, align, { pt: 22, required: true }) +
    (s.note ? text(ed(ctx, `${s.id}.note`, s.note), { align, color: pp.subtle, "font-size": "13px", "font-family": ctx.t.bodyFont, padding: "14px 0 0 0" }) : "");

  if (s.variant === "card") {
    const boxBg = p.tint;
    const pp: Palette = { ...p, bg: boxBg };
    return [{
      body: col(inner(pp), `padding="36px 32px" background-color="${boxBg}" border-radius="${ctx.t.radius}px"${boxBorder(ctx, p)}`),
    }];
  }
  return [{ body: col(inner(p)) }];
};

const imageSection: R<"image"> = (s, ctx, p) => {
  const full = s.variant === "full";
  const im = image(ctx, p, `${s.id}.url`, s.url, s.alt, { radius: s.variant === "rounded" ? ctx.t.radius : 0, href: s.link, hrefPath: `${s.id}.link`, height: 280 });
  const cap = s.caption
    ? text(ed(ctx, `${s.id}.caption`, s.caption), { align: "center", color: p.subtle, "font-size": "13px", "font-family": ctx.t.bodyFont, padding: `12px ${full ? 40 : 0}px 0` })
    : "";
  if (!im && !cap) return [];
  return [{ body: col(im + cap), padX: full ? 0 : undefined }];
};

const stats: R<"stats"> = (s, ctx, p) => {
  const rows: Row[] = [];
  if (s.heading) rows.push({ body: col(headingText(ctx, p, `${s.id}.heading`, s.heading, 2, s.align, { pb: 0 })) });
  const n = Math.max(1, Math.min(4, s.items.length));
  const cards = s.variant === "cards";
  const cols = s.items.slice(0, 4).map((it, i) => {
    const content =
      `<div style="font-family:${attr(ctx.t.headingFont)};font-size:${n >= 4 ? 28 : 34}px;font-weight:750;letter-spacing:-0.03em;line-height:1.1;color:${cards ? p.heading : ctx.t.primary === p.bg ? p.heading : p.accentText};">${ed(ctx, `${s.id}.items.${i}.value`, it.value)}</div>` +
      `<div style="${labelFont(ctx)}font-size:14px;line-height:1.4;color:${p.muted};margin-top:6px;">${ed(ctx, `${s.id}.items.${i}.label`, it.label)}</div>`;
    const a = cards
      ? `width="${Math.floor(100 / n)}%" ${gutter(i, n, 12)} inner-background-color="${p.tint}" inner-border-radius="${ctx.t.radius}px"${boxBorder(ctx, p, "inner-border")}`
      : `width="${Math.floor(100 / n)}%" css-class="aed-gcol"`;
    return col(text(content, { align: s.align, padding: cards ? "22px 16px" : "0 8px", "font-family": ctx.t.bodyFont }), a);
  });
  rows.push({ body: cols.join(""), gapTop: 24 });
  return rows;
};

const quote: R<"quote"> = (s, ctx, p) => {
  const align = s.variant === "large" ? "center" : s.align;
  const large = s.variant === "large";
  const mark = `<div style="font-family:Georgia,serif;font-size:${large ? 64 : 48}px;line-height:0.8;color:${p.accentFill === p.bg ? p.heading : p.accentFill};height:${large ? 34 : 26}px;">&ldquo;</div>`;
  const q = `<div style="font-family:${attr(large ? ctx.t.headingFont : ctx.t.headingFont)};font-size:${large ? 26 : 20}px;line-height:1.45;font-weight:${large ? 500 : 500};letter-spacing:-0.01em;color:${p.heading};margin:14px 0 22px;">${ed(ctx, `${s.id}.quote`, s.quote)}</div>`;
  const who =
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${align === "center" ? 'align="center"' : ""}><tr>` +
    `<td valign="middle" style="padding-right:12px;">${avatar(ctx, p, s.author, s.avatarUrl, 40, `${s.id}.avatarUrl`)}</td>` +
    `<td valign="middle" style="text-align:left;"><div style="font-weight:650;font-size:15px;color:${p.heading};">${ed(ctx, `${s.id}.author`, s.author)}</div>` +
    (s.role ? `<div style="font-size:14px;color:${p.muted};">${ed(ctx, `${s.id}.role`, s.role)}</div>` : "") +
    `</td></tr></table>`;
  const content = text(mark + q + who, { align, padding: "0", "font-family": ctx.t.bodyFont });
  if (s.variant === "card") {
    return [{ body: col(content, `padding="32px" background-color="${p.tint}" border-radius="${ctx.t.radius}px"${boxBorder(ctx, p)}`) }];
  }
  return [{ body: col(content) }];
};

const products: R<"products"> = (s, ctx, p) => {
  const rows: Row[] = [];
  if (s.heading) rows.push({ body: col(headingText(ctx, p, `${s.id}.heading`, s.heading, 2, s.align, { pb: 0 })) });
  const info = (i: number, align: string) => {
    const it = s.items[i]!;
    return (
      text(
        `<div style="font-family:${attr(ctx.t.headingFont)};font-size:17px;font-weight:650;color:${p.heading};letter-spacing:-0.01em;">${ed(ctx, `${s.id}.items.${i}.title`, it.title)}</div>` +
          (it.description ? `<div style="font-size:14px;line-height:1.55;color:${p.muted};margin-top:4px;">${ed(ctx, `${s.id}.items.${i}.description`, it.description)}</div>` : "") +
          (it.price ? `<div style="font-size:16px;font-weight:700;color:${p.heading};margin-top:10px;">${ed(ctx, `${s.id}.items.${i}.price`, it.price)}</div>` : ""),
        { align, padding: "14px 0 0 0", "font-family": ctx.t.bodyFont },
      ) + (it.button ? button(ctx, p, `${s.id}.items.${i}.button`, it.button, align, { size: "sm", pt: 14 }) : "")
    );
  };
  if (s.variant === "list") {
    s.items.forEach((it, i) => {
      const im = image(ctx, p, `${s.id}.items.${i}.imageUrl`, it.imageUrl, it.title, { height: 150 });
      rows.push({
        body: `<mj-group>${col(im, 'width="38%" vertical-align="middle" padding="0 16px 0 0"')}${col(info(i, "left").replace('padding="14px 0 0 0"', 'padding="0"'), 'width="62%" vertical-align="middle"')}</mj-group>`,
        gapTop: 24,
      });
    });
    return rows;
  }
  for (let r = 0; r < s.items.length; r += 2) {
    const cols = s.items.slice(r, r + 2).map((it, k) => {
      const i = r + k;
      const im = image(ctx, p, `${s.id}.items.${i}.imageUrl`, it.imageUrl, it.title, { height: 200 });
      return col(im + info(i, s.align), `width="50%" ${gutter(k, 2, 24)}`);
    });
    rows.push({ body: cols.join(""), gapTop: 24 });
  }
  return rows;
};

const eventSection: R<"event"> = (s, ctx, p) => {
  const ticket = s.variant === "ticket";
  const detail = (icon: string, label: string, path: string, v: string) =>
    `<tr><td valign="top" style="padding:0 12px 12px 0;width:22px;font-size:16px;">${icon}</td><td valign="top" style="padding:0 0 12px;"><div style="${labelFont(ctx)}font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${p.subtle};">${label}</div><div style="font-size:16px;font-weight:600;color:${p.heading};margin-top:2px;">${ed(ctx, path, v)}</div></td></tr>`;
  const details =
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;">` +
    detail("📅", "Date", `${s.id}.date`, s.date) +
    (s.time ? detail("🕒", "Time", `${s.id}.time`, s.time) : "") +
    (s.location ? detail("📍", "Where", `${s.id}.location`, s.location) : "") +
    `</table>`;
  const content =
    headingText(ctx, p, `${s.id}.title`, s.title, 2, "left", { pb: s.description ? 8 : 0 }) +
    (s.description ? bodyText(ctx, p, `${s.id}.description`, s.description, "left", { color: p.muted }) : "") +
    text(details, { padding: "0", "font-family": ctx.t.bodyFont }) +
    (s.button ? button(ctx, p, `${s.id}.button`, s.button, "left", { pt: 10 }) : "");
  if (ticket) {
    return [{
      body: col(content, `padding="30px" border="${ctx.t.style.cardBorderStrong ? `1.5px solid ${p.heading}` : `1px solid ${p.border}`}" border-radius="${ctx.t.radius}px" background-color="${p.bg}"`),
    }];
  }
  return [{ body: col(content) }];
};

const divider: R<"divider"> = (s, ctx, p) => {
  if (s.variant === "space") return [{ body: col(`<mj-spacer height="8px" />`) }];
  if (s.variant === "dots")
    return [{ body: col(text("&bull;&nbsp;&nbsp;&nbsp;&bull;&nbsp;&nbsp;&nbsp;&bull;", { align: "center", color: p.subtle, "font-size": "14px", padding: "0" })) }];
  return [{ body: col(`<mj-divider border-color="${p.border}" border-width="1px" padding="0" />`) }];
};

const signature: R<"signature"> = (s, ctx, p) => {
  const meta = [s.title ? ed(ctx, `${s.id}.title`, s.title) : "", s.company ? ed(ctx, `${s.id}.company`, s.company) : ""].filter(Boolean).join(" &middot; ");
  const contact = [s.email ? ed(ctx, `${s.id}.email`, s.email) : "", s.phone ? ed(ctx, `${s.id}.phone`, s.phone) : ""].filter(Boolean).join(" &middot; ");
  const nameBlock =
    `<div style="font-weight:650;font-size:16px;color:${p.heading};">${ed(ctx, `${s.id}.name`, s.name)}</div>` +
    (meta ? `<div style="font-size:14px;color:${p.muted};margin-top:2px;">${meta}</div>` : "") +
    (contact ? `<div style="font-size:13px;color:${p.subtle};margin-top:4px;">${contact}</div>` : "");
  const signoff = `<div style="font-size:${ctx.t.type.body}px;color:${p.text};margin:0 0 16px;">${ed(ctx, `${s.id}.signoff`, s.signoff)}</div>`;
  const block =
    s.variant === "card"
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle" style="padding-right:14px;">${avatar(ctx, p, s.name, s.avatarUrl, 48, `${s.id}.avatarUrl`)}</td><td valign="middle">${nameBlock}</td></tr></table>`
      : nameBlock;
  return [{ body: col(text(signoff + block, { padding: "0", "font-family": ctx.t.bodyFont, align: "left" })) }];
};

const footer: R<"footer"> = (s, ctx, p) => {
  const align = s.variant === "centered" ? "center" : "left";
  const links = s.links
    .map((l, i) => `<a href="${attr(safeUrl(l.url))}" style="color:${p.muted};text-decoration:underline;">${linkLabel(ctx, `${s.id}.links.${i}`, l)}</a>`)
    .join("&nbsp;&nbsp;&middot;&nbsp;&nbsp;");
  const lines = [
    `<div style="font-weight:650;color:${p.text};font-size:14px;margin-bottom:6px;">${ed(ctx, `${s.id}.companyName`, s.companyName)}</div>`,
    s.address ? `<div>${ed(ctx, `${s.id}.address`, s.address)}</div>` : "",
    links ? `<div style="margin-top:12px;">${links}</div>` : "",
    s.note ? `<div style="margin-top:12px;">${ed(ctx, `${s.id}.note`, s.note)}</div>` : "",
    s.unsubscribeLabel
      ? `<div style="margin-top:8px;"><a href="{{unsubscribe_url}}" style="color:${p.muted};text-decoration:underline;">${ed(ctx, `${s.id}.unsubscribeLabel`, s.unsubscribeLabel)}</a></div>`
      : "",
  ].join("");
  return [{ body: col(text(lines, { align, color: p.subtle, "font-size": "12px", "line-height": "1.6", "font-family": ctx.t.bodyFont, padding: "0" })) }];
};

const RENDERERS: { [K in Section["type"]]: R<K> } = {
  header,
  hero,
  text: textSection,
  features,
  cta,
  image: imageSection,
  stats,
  quote,
  products,
  event: eventSection,
  divider,
  signature,
  footer,
};

// ---------- document ----------

export function renderMjml(doc: EmailDoc, brand: Brand, opts: RenderOptions = {}): string {
  const t = makeTokens(doc, brand, { dark: !!opts.dark });
  const ctx: Ctx = { t, brand, doc, editable: !!opts.editable };
  const card = doc.theme.layout === "card";

  // Render each section into rows, then into mj-sections with padding + card corners.
  const blocks = doc.sections.map((s) => {
    const bgKey = card ? s.background : s.background === "canvas" ? "surface" : s.background;
    const p = t.palette(bgKey, s.bgColor);
    const rows = (RENDERERS[s.type] as R<typeof s.type>)(s as never, ctx, p);
    return { s, p, rows, inCard: card && s.background !== "canvas" };
  });

  const out: string[] = [];
  const st = t.style;
  // An outline around the email card (Classic, Tech).
  const frameColor = st.cardBorderStrong ? t.palette("surface").heading : t.palette("surface").border;
  const frame = card && st.cardBorder ? `${st.cardBorder}px solid ${frameColor}` : "";
  if (card) out.push(`<mj-section background-color="${t.canvas}" padding="12px 0"><mj-column><mj-spacer height="12px" /></mj-column></mj-section>`);

  blocks.forEach((b, bi) => {
    if (!b.rows.length) return;
    const prevIn = bi > 0 && blocks.slice(0, bi).reverse().find((x) => x.rows.length)?.inCard;
    const nextIn = blocks.slice(bi + 1).find((x) => x.rows.length)?.inCard;
    const groupStart = b.inCard && !prevIn;
    const groupEnd = b.inCard && !nextIn;
    const sp = t.space[b.s.padding];

    // Hairline rules between neighbouring sections on the same background (Editorial, Elegant).
    const prev = blocks.slice(0, bi).reverse().find((x) => x.rows.length);
    if (st.rules && prev && prev.p.bg === b.p.bg && prev.s.type !== "divider" && b.s.type !== "divider" && prev.inCard === b.inCard) {
      out.push(
        `<mj-section background-color="${b.p.bg}" padding="0 ${t.space.x}px" css-class="aed-rule"><mj-column><mj-divider border-color="${b.p.border}" border-width="1px" padding="0" /></mj-column></mj-section>`,
      );
    }

    // A background image spans the whole section: its rows sit in one wrapper that carries the image.
    const img = b.s.bgImage;
    // A brand band with a gradient: one wrapper carries it across all of the section's rows.
    const grad = !img && t.gradient && b.s.background === "primary" && !b.s.bgColor;
    const wrap = img || grad;
    // The overlay is each row's translucent background colour over the image (clients without rgba just show the image).
    const dim = img ? (b.s.bgDim ?? 0) : 0;
    const rowsOut: string[] = [];
    let wrapRadius = "";

    b.rows.forEach((row, ri) => {
      const first = ri === 0;
      const last = ri === b.rows.length - 1;
      const top = first ? sp : (row.gapTop ?? 16);
      const bottom = last ? sp : 0;
      const x = row.padX ?? t.space.x;
      const R = t.radius;
      const radius = !b.inCard || !R ? "" : groupStart && first && groupEnd && last ? `${R}px` : groupStart && first ? `${R}px ${R}px 0 0` : groupEnd && last ? `0 0 ${R}px ${R}px` : "";
      const borders = b.inCard && frame
        ? ` border-left="${frame}" border-right="${frame}"${groupStart && first ? ` border-top="${frame}"` : ""}${groupEnd && last ? ` border-bottom="${frame}"` : ""}`
        : "";
      const classes = [`aed-row`, row.padX === 0 ? "aed-flush" : "", ctx.editable ? `aed-sec aed-sec-${b.s.id}` : "", first ? "aed-first" : ""].filter(Boolean).join(" ");
      if (wrap) {
        if (first && radius) wrapRadius = groupEnd && b.rows.length === 1 ? radius : groupStart ? `${R}px ${R}px 0 0` : "";
        if (last && groupEnd && R && b.inCard) wrapRadius = groupStart ? `${R}px` : `0 0 ${R}px ${R}px`;
      }
      rowsOut.push(
        `<mj-section${wrap ? (dim ? ` background-color="${rgba(b.p.bg, dim)}"` : "") : ` background-color="${b.p.bg}"`} padding="${top}px ${x}px ${bottom}px"${!wrap && radius ? ` border-radius="${radius}"` : ""}${borders} text-align="${b.s.align}" css-class="${classes}">${row.body}</mj-section>`,
      );
    });
    if (img) {
      out.push(
        `<mj-wrapper background-url="${attr(img)}" background-size="cover" background-position="center center" background-repeat="no-repeat" background-color="${b.p.bg}" padding="0"${wrapRadius ? ` border-radius="${wrapRadius}"` : ""} css-class="aed-bgimg">${rowsOut.join("")}</mj-wrapper>`,
      );
    } else if (grad) {
      out.push(`<mj-wrapper background-color="${b.p.bg}" padding="0"${wrapRadius ? ` border-radius="${wrapRadius}"` : ""} css-class="aed-grad">${rowsOut.join("")}</mj-wrapper>`);
    } else out.push(...rowsOut);
  });

  if (card) out.push(`<mj-section background-color="${t.canvas}" padding="12px 0"><mj-column><mj-spacer height="12px" /></mj-column></mj-section>`);

  const fontTags = [...new Set(t.fontIds)]
    .map((id) => ({ f: getFont(id), href: googleFontsUrl([id]) }))
    .filter((x) => x.href)
    .map(({ f, href }) => `<mj-font name="${esc(f.name)}" href="${attr(href!)}" />`)
    .join("");
  const ink = t.palette("surface");

  return `<mjml lang="en">
<mj-head>
${fontTags}
<mj-attributes>
<mj-all font-family="${attr(t.bodyFont)}" />
<mj-text color="${ink.text}" font-size="${t.type.body}px" line-height="${t.type.bodyLine}" padding="0" />
<mj-section padding="0" />
<mj-column padding="0" />
</mj-attributes>
${t.gradient ? `<mj-style inline="inline">
  .aed-grad, .aed-grad > table { background-image: ${t.gradient} !important; }
  .aed-gbtn td, .aed-gbtn a { background-image: ${t.gradient} !important; }
</mj-style>` : ""}
<mj-style>
  .aed-h1 { display:inline-block; }
  @media only screen and (max-width:480px) {
    .aed-h1 { font-size:${Math.round(t.type.h1 * 0.78)}px !important; line-height:1.15 !important; }
    .aed-h2 { font-size:${Math.round(t.type.h2 * 0.86)}px !important; }
    .aed-gcol > table > tbody > tr > td { padding-left:0 !important; padding-right:0 !important; }
    .aed-gcol { padding-bottom:20px !important; }
    .aed-row .aed-gcol:last-child { padding-bottom:0 !important; }
    .aed-row:not(.aed-flush) > table > tbody > tr > td, .aed-rule > table > tbody > tr > td { padding-left:${Math.min(t.space.x, 28)}px !important; padding-right:${Math.min(t.space.x, 28)}px !important; }
  }
  a { text-decoration-thickness: 1px; }
</mj-style>
</mj-head>
<mj-body background-color="${t.canvas}" width="600px">
${out.join("\n")}
</mj-body>
</mjml>`;
}

export { mix };
