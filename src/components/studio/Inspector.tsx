"use client";

import { STYLES } from "@/lib/email/styles";
import {
  AlignCenter, AlignLeft, ArrowUp, Plus, Trash2,
} from "lucide-react";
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
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Field label="Spacing">
            <Segmented size="sm" value={section.padding} onChange={(v) => onPatch({ padding: v })}
              options={[{ value: "compact", label: "S" }, { value: "normal", label: "M" }, { value: "spacious", label: "L" }]} />
          </Field>
          <Field label="Align">
            <div className="w-[76px]">
              <Segmented size="sm" value={section.align} onChange={(v) => onPatch({ align: v })}
                options={[{ value: "left", label: <AlignLeft size={13} />, title: "Left" }, { value: "center", label: <AlignCenter size={13} />, title: "Center" }]} />
            </div>
          </Field>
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

// ---------- theme / email settings ----------

/** Mini thumbnails of each style, drawn in the brand's primary colour. */
function PresetSwatch({ k, primary }: { k: Theme["preset"]; primary: string }) {
  const p = primary;
  const box = "h-full w-full overflow-hidden rounded-md p-2 flex flex-col gap-1";
  const line = (w: string, c: string, h = "h-1", r = "rounded-sm") => <div className={cx(h, r)} style={{ width: w, background: c }} />;
  switch (k) {
    case "bold":
      return <div className={cx(box, "items-center")} style={{ background: p }}>{line("80%", "rgba(255,255,255,.95)", "h-2.5")}{line("55%", "rgba(255,255,255,.95)", "h-2.5")}<div className="mt-auto h-2.5 w-9 rounded-full bg-white" /></div>;
    case "editorial":
      return <div className={box} style={{ background: "#F5EFE5" }}><div className="font-serif text-[14px] leading-none text-zinc-800">Aa</div><div className="h-px w-full bg-zinc-300" />{line("90%", "#D4D4D8")}{line("70%", "#D4D4D8")}<div className="h-px w-full bg-zinc-300" /></div>;
    case "playful":
      return <div className={cx(box, "items-center")} style={{ background: `color-mix(in srgb, ${p} 14%, white)` }}><div className="h-2 w-10 rounded-full" style={{ background: p }} /><div className="flex gap-1">{[0, 1, 2].map((i) => <div key={i} className="h-3 w-3 rounded-full bg-white" />)}</div><div className="mt-auto h-2.5 w-9 rounded-full" style={{ background: p }} /></div>;
    case "classic":
      return <div className="flex h-full w-full flex-col overflow-hidden rounded-md bg-zinc-100 ring-1 ring-inset ring-zinc-300"><div className="h-3" style={{ background: p }} /><div className="flex flex-1 flex-col gap-1 bg-white p-1.5"><div className="flex items-center gap-1"><div className="h-2 w-0.5" style={{ background: p }} />{line("60%", "#3F3F46", "h-1.5")}</div>{line("85%", "#E4E4E7")}<div className="mt-auto h-2.5 w-9" style={{ background: p }} /></div></div>;
    case "elegant":
      return <div className={cx(box, "items-center bg-zinc-900")}><div className="text-[7px] font-light tracking-[0.3em] text-zinc-100">AURELIA</div>{line("60%", "rgba(255,255,255,.25)")}<div className="mt-auto h-2.5 w-10 border border-zinc-300" /></div>;
    case "tech":
      return <div className="flex h-full w-full flex-col overflow-hidden rounded-md border-2 border-zinc-900 bg-white"><div className="flex flex-1 flex-col gap-1 bg-zinc-900 p-1.5"><div className="w-fit border border-zinc-400 px-0.5 font-mono text-[6px] leading-tight text-zinc-200">NEW</div>{line("80%", "#fff", "h-1.5")}</div><div className="flex gap-1 p-1.5">{[0, 1, 2].map((i) => <div key={i} className="h-2.5 flex-1 border border-zinc-800" />)}</div></div>;
    case "personal":
      return <div className={cx(box, "bg-white ring-1 ring-inset ring-zinc-200")}><div className="text-[8px] leading-none text-zinc-500">Hi Sam,</div>{line("95%", "#D4D4D8")}{line("88%", "#D4D4D8")}{line("60%", "#D4D4D8")}<div className="mt-auto text-[7px] italic text-zinc-500">— Maya</div></div>;
    default:
      return <div className={cx(box, "bg-white ring-1 ring-inset ring-zinc-200")}>{line("60%", "#27272A", "h-2")}{line("85%", "#E4E4E7")}{line("70%", "#E4E4E7")}<div className="mt-auto h-2.5 w-8 rounded" style={{ background: p }} /></div>;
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
            {STYLES.map((p) => (
              <button key={p.key} onClick={() => onStyle(p.key)} aria-pressed={t.preset === p.key}
                className={cx("rounded-xl border p-1.5 text-left transition", t.preset === p.key ? "border-brand-500 ring-2 ring-brand-500/25" : "border-zinc-200 hover:border-zinc-300")}>
                <div className="h-14" aria-hidden><PresetSwatch k={p.key} primary={dark ? brand.dark.primaryColor : (t.primaryColor ?? brand.primaryColor)} /></div>
                <div className="px-1 pb-0.5 pt-1.5">
                  <div className="text-[12.5px] font-semibold text-zinc-800">{p.name}</div>
                  <div className="text-[11px] text-zinc-400">{p.desc}</div>
                </div>
              </button>
            ))}
          </div>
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
