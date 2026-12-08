"use client";

import { STYLES } from "@/lib/email/styles";
import {
  AlignCenter, AlignLeft, ArrowUp, Check, ChevronDown, Plus, Trash2,
} from "lucide-react";
import { useState } from "react";
import { Brand, EmailDoc, Link, SECTION_VARIANTS, Section, SectionBackground, Theme } from "@/lib/email/schema";
import { makeTokens } from "@/lib/email/tokens";
import { FontPicker } from "../FontPicker";
import { Button, Field, IconButton, Segmented, cx } from "../ui";

// ---------- field config ----------

type F =
  | { k: string; label: string; kind: "text" | "textarea"; opt?: boolean; placeholder?: string; rows?: number }
  | { k: string; label: string; kind: "image"; opt?: boolean }
  | { k: string; label: string; kind: "link"; opt?: boolean }
  | { k: string; label: string; kind: "links" }
  | { k: string; label: string; kind: "items"; item: string; fields: F[]; make: () => Record<string, unknown> };

const link = (label = "Learn more"): Link => ({ label, url: "https://" });

const FIELDS: Record<Section["type"], F[]> = {
  header: [{ k: "links", label: "Navigation links", kind: "links" }],
  hero: [
    { k: "eyebrow", label: "Eyebrow", kind: "text", opt: true },
    { k: "headline", label: "Headline", kind: "textarea", rows: 2 },
    { k: "subheadline", label: "Subheadline", kind: "textarea", opt: true },
    { k: "button", label: "Button", kind: "link", opt: true },
    { k: "secondaryLink", label: "Secondary link", kind: "link", opt: true },
    { k: "imageUrl", label: "Image", kind: "image", opt: true },
  ],
  text: [
    { k: "heading", label: "Heading", kind: "text", opt: true },
    { k: "body", label: "Body", kind: "textarea", rows: 8 },
  ],
  features: [
    { k: "heading", label: "Heading", kind: "text", opt: true },
    { k: "intro", label: "Intro", kind: "textarea", opt: true },
    {
      k: "items", label: "Items", kind: "items", item: "item",
      fields: [
        { k: "icon", label: "Icon (emoji)", kind: "text", opt: true },
        { k: "title", label: "Title", kind: "text" },
        { k: "body", label: "Text", kind: "textarea", rows: 2 },
      ],
      make: () => ({ icon: "✨", title: "New point", body: "One sentence about it." }),
    },
  ],
  cta: [
    { k: "headline", label: "Headline", kind: "text" },
    { k: "body", label: "Text", kind: "textarea", opt: true },
    { k: "button", label: "Button", kind: "link" },
    { k: "note", label: "Small print", kind: "text", opt: true },
  ],
  image: [
    { k: "url", label: "Image", kind: "image", opt: true },
    { k: "alt", label: "Alt text", kind: "text" },
    { k: "caption", label: "Caption", kind: "text", opt: true },
    { k: "link", label: "Link when clicked", kind: "text", opt: true, placeholder: "https://" },
  ],
  stats: [
    { k: "heading", label: "Heading", kind: "text", opt: true },
    {
      k: "items", label: "Stats", kind: "items", item: "stat",
      fields: [ { k: "value", label: "Value", kind: "text" }, { k: "label", label: "Label", kind: "text" } ],
      make: () => ({ value: "10×", label: "label" }),
    },
  ],
  quote: [
    { k: "quote", label: "Quote", kind: "textarea", rows: 4 },
    { k: "author", label: "Author", kind: "text" },
    { k: "role", label: "Role", kind: "text", opt: true },
    { k: "avatarUrl", label: "Photo", kind: "image", opt: true },
  ],
  products: [
    { k: "heading", label: "Heading", kind: "text", opt: true },
    {
      k: "items", label: "Products", kind: "items", item: "product",
      fields: [
        { k: "imageUrl", label: "Image", kind: "image", opt: true },
        { k: "title", label: "Name", kind: "text" },
        { k: "description", label: "Description", kind: "text", opt: true },
        { k: "price", label: "Price", kind: "text", opt: true },
        { k: "button", label: "Button", kind: "link", opt: true },
      ],
      make: () => ({ imageUrl: null, title: "New product", description: null, price: "$0", button: link("Shop now") }),
    },
  ],
  event: [
    { k: "title", label: "Event name", kind: "text" },
    { k: "date", label: "Date", kind: "text" },
    { k: "time", label: "Time", kind: "text", opt: true },
    { k: "location", label: "Location", kind: "text", opt: true },
    { k: "description", label: "Description", kind: "textarea", opt: true },
    { k: "button", label: "Button", kind: "link", opt: true },
  ],
  divider: [],
  signature: [
    { k: "signoff", label: "Sign-off", kind: "text" },
    { k: "name", label: "Name", kind: "text" },
    { k: "title", label: "Title", kind: "text", opt: true },
    { k: "company", label: "Company", kind: "text", opt: true },
    { k: "email", label: "Email", kind: "text", opt: true },
    { k: "phone", label: "Phone", kind: "text", opt: true },
    { k: "avatarUrl", label: "Photo", kind: "image", opt: true },
  ],
  footer: [
    { k: "companyName", label: "Company", kind: "text" },
    { k: "address", label: "Address", kind: "text", opt: true },
    { k: "links", label: "Links", kind: "links" },
    { k: "note", label: "Why they get this", kind: "textarea", opt: true, rows: 2 },
    { k: "unsubscribeLabel", label: "Unsubscribe label", kind: "text", opt: true },
  ],
};

const human = (s: string) => s.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

// ---------- section inspector ----------

const BG_OPTIONS: { key: SectionBackground; label: string }[] = [
  { key: "surface", label: "White" },
  { key: "tint", label: "Tint" },
  { key: "primary", label: "Brand" },
  { key: "dark", label: "Dark" },
  { key: "canvas", label: "Page" },
];

/** Text a field gets when it is switched on, so it shows up in the email ready to edit in place. */
const STARTER_TEXT: Record<string, string> = {
  eyebrow: "New", subheadline: "Add a supporting sentence.", heading: "Heading", intro: "Add a short intro.",
  body: "Add your text here.", note: "Add a short note.", caption: "Add a caption", role: "Role, Company",
  description: "Add a description.", time: "6:00 PM", location: "Location", title: "Title", company: "Company",
  email: "you@example.com", phone: "+1 555 0100", address: "Street, City", unsubscribeLabel: "Unsubscribe",
  price: "$0", icon: "✨", link: "https://",
};

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-left transition hover:bg-zinc-50">
      <span className={cx("text-[12.5px]", on ? "font-medium text-zinc-700" : "text-zinc-400")}>{label}</span>
      <span className={cx("relative h-[18px] w-[30px] shrink-0 rounded-full transition-colors", on ? "bg-brand-500" : "bg-zinc-200")}>
        <span className={cx("absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-all", on ? "left-[14px]" : "left-[2px]")} />
      </span>
    </button>
  );
}

/** Add, remove and reorder repeated items. Their text is edited in the email itself. */
function ListManager({ label, itemName, items, title, onChange, make }: {
  label: string;
  itemName: string;
  items: Record<string, unknown>[];
  title: (it: Record<string, unknown>) => string;
  onChange: (next: Record<string, unknown>[]) => void;
  make: () => Record<string, unknown>;
}) {
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium text-zinc-600">{label}</div>
      <div className="space-y-1">
        {items.map((it, i) => (
          <div key={i} className="group flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5">
            <span className="w-4 text-center text-[11.5px] tabular-nums text-zinc-400">{i + 1}</span>
            <span className="flex-1 truncate text-[12.5px] text-zinc-700">{title(it) || itemName}</span>
            <IconButton label="Move up" disabled={i === 0} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; onChange(n); }}>
              <ArrowUp size={13} />
            </IconButton>
            <IconButton label={`Remove ${itemName}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Trash2 size={13} />
            </IconButton>
          </div>
        ))}
        <Button size="sm" variant="ghost" onClick={() => onChange([...items, make()])}>
          <Plus size={13} /> Add {itemName}
        </Button>
      </div>
    </div>
  );
}

export function SectionInspector({ section, doc, brand, dark, onPatch }: {
  section: Section;
  doc: EmailDoc;
  brand: Brand;
  /** Show swatches in the brand's dark mode colours (matches the dark preview). */
  dark: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
}) {
  const tokens = makeTokens(doc, brand, { dark });
  const r = section as unknown as Record<string, unknown>;
  const fields = FIELDS[section.type];
  // Optional text and links can be switched on or off; images are added by clicking them in the email.
  const toggles = fields.filter((f) => "opt" in f && f.opt && f.kind !== "image");
  const lists = fields.filter((f) => f.kind === "items" || f.kind === "links");
  const site = brand.website ?? "https://";

  const turnOn = (f: F) =>
    f.kind === "link" ? { label: f.k === "button" ? "Get started" : "Learn more", url: site } : (STARTER_TEXT[f.k] ?? f.label);

  return (
    <div className="rise flex h-full flex-col">
      <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {SECTION_VARIANTS[section.type].length > 1 && (
          <Field label="Layout">
            <div className="grid grid-cols-2 gap-1.5">
              {SECTION_VARIANTS[section.type].map((v) => (
                <button key={v} onClick={() => onPatch({ variant: v })}
                  className={cx("rounded-lg border px-2 py-1.5 text-[12.5px] font-medium transition",
                    section.variant === v ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500" : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900")}>
                  {human(v)}
                </button>
              ))}
            </div>
          </Field>
        )}
        <Field label="Background">
          <div className="flex gap-1.5">
            {BG_OPTIONS.map((b) => {
              const c = tokens.palette(b.key).bg;
              const name = dark && b.key === "surface" ? "Card" : b.label;
              return (
                <button key={b.key} title={name} onClick={() => onPatch({ background: b.key })} className="group flex flex-1 flex-col items-center gap-1">
                  <span className={cx("h-7 w-full rounded-md border transition", section.background === b.key ? "border-brand-500 ring-2 ring-brand-500/30" : "border-zinc-200 group-hover:border-zinc-300")} style={{ background: c }} />
                  <span className={cx("text-[10.5px]", section.background === b.key ? "font-semibold text-zinc-800" : "text-zinc-400")}>{name}</span>
                </button>
              );
            })}
          </div>
        </Field>
        <div className={cx("grid gap-2", alignMatters(section) ? "grid-cols-[1fr_auto]" : "grid-cols-1")}>
          <Field label="Spacing">
            <Segmented size="sm" value={section.padding} onChange={(v) => onPatch({ padding: v })}
              options={[{ value: "compact", label: "S" }, { value: "normal", label: "M" }, { value: "spacious", label: "L" }]} />
          </Field>
          {alignMatters(section) && (
            <Field label="Align">
              <div className="w-[76px]">
                <Segmented size="sm" value={section.align} onChange={(v) => onPatch({ align: v })}
                  options={[{ value: "left", label: <AlignLeft size={13} />, title: "Left" }, { value: "center", label: <AlignCenter size={13} />, title: "Center" }]} />
              </div>
            </Field>
          )}
        </div>

        {toggles.length > 0 && (
          <div>
            <div className="mb-1 text-[12px] font-medium text-zinc-600">Show</div>
            {toggles.map((f) => (
              <Toggle key={f.k} label={f.label} on={r[f.k] !== null && r[f.k] !== undefined}
                onChange={(on) => onPatch({ [f.k]: on ? turnOn(f) : null })} />
            ))}
          </div>
        )}

        {lists.map((f) => {
          const items = (r[f.k] as Record<string, unknown>[]) ?? [];
          return f.kind === "items" ? (
            <ListManager key={f.k} label={f.label} itemName={f.item} items={items}
              title={(it) => String(it.title ?? it.value ?? "")} make={f.make} onChange={(v) => onPatch({ [f.k]: v })} />
          ) : (
            <ListManager key={f.k} label={f.label} itemName="link" items={items}
              title={(it) => String(it.label ?? "")} make={() => link("Link")} onChange={(v) => onPatch({ [f.k]: v })} />
          );
        })}

        <p className="rounded-lg bg-zinc-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-zinc-500 ring-1 ring-zinc-100">
          Edit text by clicking it in the email. Click a button, link or image there to change where it goes.
        </p>
      </div>
    </div>
  );
}

/**
 * Whether the Align control does anything for this section. Many layouts fix the alignment
 * themselves (a "Centered" or "Left" hero, a large quote, a centered footer…), so it's hidden there.
 */
function alignMatters(s: Section): boolean {
  switch (s.type) {
    case "hero": return s.variant === "image-top" || s.variant === "image-bottom";
    case "quote": return s.variant !== "large";
    case "products": return s.variant !== "list";
    case "text": case "features": case "cta": case "stats": return true;
    default: return false; // header, footer, image, event, divider, signature
  }
}

// ---------- theme / email settings ----------

/**
 * A tiny email for each style: the page colour around a mini card, drawn in the brand's
 * primary colour. Every thumbnail uses the same frame so the styles compare at a glance.
 */
function PresetSwatch({ k, primary }: { k: Theme["preset"]; primary: string }) {
  const p = primary;
  const soft = `color-mix(in srgb, ${p} 14%, white)`;
  const bar = (w: string, h: number, c: string, r = 2) => <div style={{ width: w, height: h, background: c, borderRadius: r }} />;
  const ink = "#27272A", line = "#E4E4E7";
  const frame = (bg: string, card: React.ReactNode) => (
    <div className="flex h-full w-full items-end justify-center overflow-hidden rounded-lg px-3 pt-2.5" style={{ background: bg }}>{card}</div>
  );
  const card = "flex h-full w-full flex-col gap-[5px] p-2.5";
  switch (k) {
    case "bold":
      return frame("#F4F4F5", <div className={cx(card, "items-center rounded-t-md")} style={{ background: p }}>{bar("78%", 5, "rgba(255,255,255,.95)")}{bar("54%", 5, "rgba(255,255,255,.95)")}<div className="mt-auto">{bar("26px", 7, "#fff", 9)}</div></div>);
    case "editorial":
      return frame("#EFE6D8", <div className={card} style={{ background: "#FFFDF8" }}><div className="font-serif text-[11px] leading-none text-zinc-800">Aa</div><div className="h-px w-full bg-zinc-200" />{bar("86%", 2, "#D4D4D8")}{bar("64%", 2, "#D4D4D8")}</div>);
    case "playful":
      return frame(soft, <div className={cx(card, "items-center rounded-t-[10px] bg-white")}><div className="flex gap-1">{[0, 1, 2].map((i) => <div key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: soft }} />)}</div>{bar("60%", 3, line, 3)}<div className="mt-auto">{bar("26px", 7, p, 9)}</div></div>);
    case "classic":
      return frame("#E4E7EB", <div className="flex h-full w-full flex-col border border-b-0 border-zinc-300 bg-white"><div className="h-2" style={{ background: p }} /><div className={cx(card, "pt-1.5")}><div className="flex items-center gap-1"><div className="h-2 w-[2px]" style={{ background: p }} />{bar("55%", 4, ink, 0)}</div>{bar("80%", 2, line, 0)}<div className="mt-auto">{bar("24px", 6, p, 0)}</div></div></div>);
    case "elegant":
      return frame("#18181B", <div className={cx(card, "items-center")} style={{ background: "#FBF8F3" }}><div className="text-[6px] font-medium tracking-[0.32em] text-zinc-700">AURELIA</div>{bar("44%", 1, "#A1A1AA", 0)}<div className="mt-auto h-[7px] w-7 border border-zinc-700" /></div>);
    case "tech":
      return frame("#ECEEF1", <div className="flex h-full w-full flex-col border-[1.5px] border-b-0 border-zinc-900 bg-white"><div className="flex flex-col gap-[4px] bg-zinc-900 p-2"><div className="w-fit border border-zinc-500 px-[2px] font-mono text-[5px] leading-[7px] text-zinc-200">NEW</div>{bar("70%", 4, "#fff", 0)}</div><div className="flex gap-1 p-2">{[0, 1, 2].map((i) => <div key={i} className="h-2 flex-1 border border-zinc-800" />)}</div></div>);
    case "personal":
      return <div className="flex h-full w-full flex-col gap-[5px] rounded-lg bg-white p-3 ring-1 ring-inset ring-zinc-100"><div className="text-[7px] leading-none text-zinc-500">Hi Sam,</div>{bar("92%", 2, "#D4D4D8")}{bar("84%", 2, "#D4D4D8")}{bar("50%", 2, "#D4D4D8")}<div className="mt-auto text-[6.5px] italic leading-none text-zinc-400">— Maya</div></div>;
    default:
      return frame("#F4F4F5", <div className={cx(card, "rounded-t-md bg-white")}>{bar("52%", 5, ink)}{bar("78%", 2, line)}{bar("62%", 2, line)}<div className="mt-auto">{bar("24px", 7, p, 3)}</div></div>);
  }
}

function ColorRow({ label, value, fallback, onChange }: { label: string; value: string | null; fallback: string; onChange: (v: string | null) => void }) {
  const shown = value ?? fallback;
  return (
    <div className="flex items-center gap-2.5">
      <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-zinc-900/10" style={{ background: shown }}>
        <input type="color" value={shown} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <div className="flex-1">
        <div className="text-[12.5px] font-medium text-zinc-700">{label}</div>
        <div className="font-mono text-[11px] uppercase text-zinc-400">{shown}{value === null && " · brand"}</div>
      </div>
      {value !== null && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Reset</Button>}
    </div>
  );
}

export function ThemeInspector({ doc, brand, dark, onTheme, onStyle, onBranding }: { doc: EmailDoc; brand: Brand; dark: boolean; onTheme: (p: Partial<Theme>) => void; onStyle: (k: Theme["preset"]) => void; onBranding: () => void }) {
  const t = doc.theme;
  // Four styles show by default; the rest open with "View more". Open already if a hidden one is in use.
  const [showAllStyles, setShowAllStyles] = useState(() => STYLES.findIndex((s) => s.key === t.preset) >= 4);
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-zinc-200/80 px-4 py-3">
        <div className="text-[13px] font-semibold text-zinc-900">Email</div>
        <div className="text-[11.5px] text-zinc-400">Click any section in the preview to edit it</div>
      </div>
      <div className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-4 py-4">

        <div>
          <div className="mb-2 flex items-baseline justify-between"><span className="text-[12px] font-medium text-zinc-600">Style</span><span className="text-[11px] text-zinc-400">Redesigns the whole email</span></div>
          <div className="grid grid-cols-2 gap-2">
            {(showAllStyles ? STYLES : STYLES.slice(0, 4)).map((p) => {
              const on = t.preset === p.key;
              return (
                <button key={p.key} onClick={() => onStyle(p.key)} aria-pressed={on} title={p.desc}
                  className={cx("group rounded-xl p-1 text-left transition", on ? "bg-brand-50/60 ring-2 ring-brand-500" : "ring-1 ring-zinc-200 hover:ring-zinc-300")}>
                  <div className="h-[58px] transition group-hover:brightness-[.98]" aria-hidden><PresetSwatch k={p.key} primary={dark ? brand.dark.primaryColor : (t.primaryColor ?? brand.primaryColor)} /></div>
                  <div className="flex items-center justify-between px-1.5 pb-0.5 pt-1.5">
                    <span className={cx("text-[12.5px] font-medium", on ? "text-brand-700" : "text-zinc-700")}>{p.name}</span>
                    {on && <Check className="h-3.5 w-3.5 text-brand-600" strokeWidth={2.5} />}
                  </div>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setShowAllStyles((v) => !v)} aria-expanded={showAllStyles}
            className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[12px] font-medium text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-800">
            {showAllStyles ? "Show fewer styles" : `View more styles (${STYLES.length - 4})`}
            <ChevronDown className={cx("h-3.5 w-3.5 transition-transform", showAllStyles && "rotate-180")} />
          </button>
        </div>

        <div className="space-y-3">
          <Field label="Layout">
            <Segmented value={t.layout} onChange={(layout) => onTheme({ layout })} options={[{ value: "card", label: "Card" }, { value: "full", label: "Full width" }]} />
          </Field>
          <Field label="Corners">
            <Segmented value={t.corners} onChange={(corners) => onTheme({ corners })} options={[{ value: "sharp", label: "Sharp" }, { value: "soft", label: "Soft" }, { value: "round", label: "Round" }]} />
          </Field>
          <Field label="Buttons">
            <Segmented value={t.buttonShape} onChange={(buttonShape) => onTheme({ buttonShape })} options={[{ value: "square", label: "Square" }, { value: "rounded", label: "Rounded" }, { value: "pill", label: "Pill" }]} />
          </Field>
          <Field label="Heading font">
            <FontPicker label="Heading font" value={t.headingFont} brandFont={brand.headingFont} onChange={(headingFont) => onTheme({ headingFont })} />
          </Field>
          <Field label="Body font">
            <FontPicker label="Body font" value={t.bodyFont} brandFont={brand.bodyFont} onChange={(bodyFont) => onTheme({ bodyFont })} />
          </Field>
        </div>

        {dark ? (
          // In the dark preview the colours come from the brand's dark set, not per-email overrides.
          <div className="space-y-2.5">
            <div className="text-[12px] font-medium text-zinc-600">Dark mode colors</div>
            {([["Primary", brand.dark.primaryColor], ["Secondary", brand.dark.secondaryColor], ["Accent", brand.dark.accentColor], ["Page background", brand.dark.canvasColor], ["Card background", brand.dark.surfaceColor], ["Text", brand.dark.inkColor]] as const).map(([label, c]) => (
              <div key={label} className="flex items-center gap-2.5">
                <span className="h-7 w-7 shrink-0 rounded-md ring-1 ring-zinc-900/10" style={{ background: c }} />
                <div className="flex-1">
                  <div className="text-[12.5px] font-medium text-zinc-700">{label}</div>
                  <div className="font-mono text-[11px] uppercase text-zinc-400">{c}</div>
                </div>
              </div>
            ))}
            <p className="text-[11.5px] leading-relaxed text-zinc-500">
              These come from your brand. <button type="button" onClick={onBranding} className="font-medium text-brand-600 hover:text-brand-700">Edit in Branding</button>
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="text-[12px] font-medium text-zinc-600">Colors for this email</div>
            <ColorRow label="Primary" value={t.primaryColor} fallback={brand.primaryColor} onChange={(primaryColor) => onTheme({ primaryColor })} />
            <ColorRow label="Accent" value={t.accentColor} fallback={brand.accentColor} onChange={(accentColor) => onTheme({ accentColor })} />
            <ColorRow label="Page background" value={t.canvasColor} fallback={brand.canvasColor} onChange={(canvasColor) => onTheme({ canvasColor })} />
          </div>
        )}
      </div>
    </div>
  );
}
