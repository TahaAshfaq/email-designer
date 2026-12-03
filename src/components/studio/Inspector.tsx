"use client";

import {
  AlignCenter, AlignLeft, ArrowDown, ArrowUp, Copy, ImageIcon, Plus, Sparkles, Trash2, X,
} from "lucide-react";
import { ReactNode, useState } from "react";
import { SECTION_LABELS } from "@/lib/editor/ops";
import { Brand, EmailDoc, Link, SECTION_VARIANTS, Section, SectionBackground, Theme } from "@/lib/email/schema";
import { makeTokens } from "@/lib/email/tokens";
import { Button, CommitInput, Field, IconButton, Segmented, cx, inputCls } from "../ui";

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

// ---------- generic field renderers ----------

function Optional({ label, on, onToggle, children }: { label: string; on: boolean; onToggle: (on: boolean) => void; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className={cx("text-[12px] font-medium", on ? "text-zinc-600" : "text-zinc-400")}>{label}</span>
        <button
          onClick={() => onToggle(!on)}
          className={cx("relative h-[18px] w-[30px] rounded-full transition-colors", on ? "bg-brand-500" : "bg-zinc-200")}
          aria-label={`${on ? "Remove" : "Add"} ${label}`}
        >
          <span className={cx("absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-all", on ? "left-[14px]" : "left-[2px]")} />
        </button>
      </div>
      {on && children}
    </div>
  );
}

function LinkEditor({ value, onChange }: { value: Link; onChange: (l: Link) => void }) {
  return (
    <div className="space-y-1.5">
      <CommitInput value={value.label} onCommit={(label) => onChange({ ...value, label })} placeholder="Label" />
      <CommitInput value={value.url} onCommit={(url) => onChange({ ...value, url })} placeholder="https://" className="font-mono text-[12px] text-zinc-500" />
    </div>
  );
}

function ImageEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      {value && /^https?:/.test(value) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-24 w-full rounded-lg border border-zinc-200 object-cover" />
      )}
      <CommitInput value={value} onCommit={onChange} placeholder="Paste an image URL (https://…)" className="font-mono text-[12px]" />
      <p className="text-[11.5px] text-zinc-400">Use a public image link. Uploads and AI images come later.</p>
    </div>
  );
}

function FieldEditor({ f, value, onChange, autoFocusImage }: { f: F; value: unknown; onChange: (v: unknown) => void; autoFocusImage?: boolean }) {
  if (f.kind === "text" || f.kind === "textarea") {
    const input = (
      <CommitInput
        value={(value as string) ?? ""}
        onCommit={onChange}
        multiline={f.kind === "textarea"}
        rows={f.rows ?? 3}
        placeholder={f.placeholder}
      />
    );
    if (f.opt) return <Optional label={f.label} on={value !== null} onToggle={(on) => onChange(on ? "" : null)}>{input}</Optional>;
    return <Field label={f.label} hint={f.k === "body" ? "Blank line = new paragraph · **bold** · [link](https://…) · “- ” for bullets" : undefined}>{input}</Field>;
  }
  if (f.kind === "image") {
    const ed = <ImageEditor value={(value as string) ?? ""} onChange={(v) => onChange(v || null)} />;
    if (f.opt) return <Optional label={f.label} on={value !== null || !!autoFocusImage} onToggle={(on) => onChange(on ? "https://" : null)}>{ed}</Optional>;
    return <Field label={f.label}>{ed}</Field>;
  }
  if (f.kind === "link") {
    const ed = <LinkEditor value={(value as Link) ?? link()} onChange={onChange} />;
    if (f.opt) return <Optional label={f.label} on={value !== null} onToggle={(on) => onChange(on ? link() : null)}>{ed}</Optional>;
    return <Field label={f.label}>{ed}</Field>;
  }
  if (f.kind === "links") {
    const links = (value as Link[]) ?? [];
    return (
      <Field label={f.label}>
        <div className="space-y-2">
          {links.map((l, i) => (
            <div key={i} className="relative rounded-lg border border-zinc-200 bg-zinc-50/60 p-2 pr-8">
              <LinkEditor value={l} onChange={(nl) => onChange(links.map((x, j) => (j === i ? nl : x)))} />
              <IconButton label="Remove link" className="absolute right-1 top-1" onClick={() => onChange(links.filter((_, j) => j !== i))}>
                <X size={13} />
              </IconButton>
            </div>
          ))}
          <Button size="sm" variant="ghost" onClick={() => onChange([...links, link("Link")])}>
            <Plus size={13} /> Add link
          </Button>
        </div>
      </Field>
    );
  }
  // items
  const fi = f as Extract<F, { kind: "items" }>;
  const items = (value as Record<string, unknown>[]) ?? [];
  const set = (next: Record<string, unknown>[]) => onChange(next);
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium text-zinc-600">{f.label}</div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <details key={i} className="group rounded-lg border border-zinc-200 bg-white open:shadow-[0_1px_2px_rgba(0,0,0,.04)]">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-2 text-[13px]">
              <span className="w-4 text-center text-zinc-400 tabular-nums">{i + 1}</span>
              <span className="flex-1 truncate font-medium text-zinc-700">{String(it.title ?? it.value ?? fi.item)}</span>
              <IconButton label="Move up" disabled={i === 0} onClick={(e) => { e.preventDefault(); const n = [...items]; [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; set(n); }}>
                <ArrowUp size={13} />
              </IconButton>
              <IconButton label="Remove" onClick={(e) => { e.preventDefault(); set(items.filter((_, j) => j !== i)); }}>
                <Trash2 size={13} />
              </IconButton>
            </summary>
            <div className="space-y-3 border-t border-zinc-100 p-2.5">
              {fi.fields.map((sf) => (
                <FieldEditor key={sf.k} f={sf} value={it[sf.k] ?? null} onChange={(v) => set(items.map((x, j) => (j === i ? { ...x, [sf.k]: v } : x)))} />
              ))}
            </div>
          </details>
        ))}
        <Button size="sm" variant="ghost" onClick={() => set([...items, fi.make()])}>
          <Plus size={13} /> Add {fi.item}
        </Button>
      </div>
    </div>
  );
}

// ---------- section inspector ----------

const BG_OPTIONS: { key: SectionBackground; label: string }[] = [
  { key: "surface", label: "White" },
  { key: "tint", label: "Tint" },
  { key: "primary", label: "Brand" },
  { key: "dark", label: "Dark" },
  { key: "canvas", label: "Page" },
];

export function SectionInspector({
  section, doc, brand, index, count, focusImage, onPatch, onMove, onDuplicate, onDelete, onClose, onAi, aiBusy,
}: {
  section: Section;
  doc: EmailDoc;
  brand: Brand;
  index: number;
  count: number;
  focusImage: boolean;
  onPatch: (patch: Record<string, unknown>) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
  onAi: (instruction: string) => void;
  aiBusy: boolean;
}) {
  const tokens = makeTokens(doc, brand);
  const [ask, setAsk] = useState("");
  const r = section as unknown as Record<string, unknown>;

  return (
    <div className="rise flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-zinc-200/80 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-zinc-900">{SECTION_LABELS[section.type]}</div>
          <div className="text-[11.5px] text-zinc-400">Section {index + 1} of {count}</div>
        </div>
        <IconButton label="Move up" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={15} /></IconButton>
        <IconButton label="Move down" disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={15} /></IconButton>
        <IconButton label="Duplicate" onClick={onDuplicate}><Copy size={14} /></IconButton>
        <IconButton label="Delete section" onClick={onDelete} className="hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></IconButton>
        <IconButton label="Close" onClick={onClose}><X size={15} /></IconButton>
      </div>

      <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* AI on this section */}
        <form
          onSubmit={(e) => { e.preventDefault(); if (ask.trim()) { onAi(ask.trim()); setAsk(""); } }}
          className="rounded-xl border border-brand-200/70 bg-gradient-to-b from-brand-50/80 to-white p-2 shadow-[0_1px_2px_rgba(79,70,229,.06)]"
        >
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="ml-1 shrink-0 text-brand-500" />
            <input
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              disabled={aiBusy}
              placeholder="Ask AI to change this section…"
              className="h-7 flex-1 bg-transparent text-[13px] placeholder:text-zinc-400 focus:outline-none"
            />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {["Make it shorter", "More premium", "Punchier headline", "Rewrite"].map((q) => (
              <button key={q} type="button" disabled={aiBusy} onClick={() => onAi(q)}
                className="rounded-md bg-white px-2 py-1 text-[11.5px] font-medium text-zinc-600 ring-1 ring-zinc-200 transition hover:text-zinc-900 hover:ring-zinc-300 disabled:opacity-50">
                {q}
              </button>
            ))}
          </div>
        </form>

        <div className="space-y-3">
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
                return (
                  <button key={b.key} title={b.label} onClick={() => onPatch({ background: b.key })} className="group flex flex-1 flex-col items-center gap-1">
                    <span className={cx("h-7 w-full rounded-md border transition", section.background === b.key ? "border-brand-500 ring-2 ring-brand-500/30" : "border-zinc-200 group-hover:border-zinc-300")} style={{ background: c }} />
                    <span className={cx("text-[10.5px]", section.background === b.key ? "font-semibold text-zinc-800" : "text-zinc-400")}>{b.label}</span>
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
        </div>

        {FIELDS[section.type].length > 0 && <div className="h-px bg-zinc-100" />}

        <div className="space-y-4">
          {FIELDS[section.type].map((f) => (
            <FieldEditor key={`${section.id}-${f.k}`} f={f} value={r[f.k] ?? null} onChange={(v) => onPatch({ [f.k]: v })} autoFocusImage={focusImage && f.kind === "image"} />
          ))}
        </div>
        {section.type === "hero" || section.type === "image" ? (
          <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-zinc-400">
            <ImageIcon size={13} className="mt-0.5 shrink-0" /> Sections without an image hide the image slot when you export.
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ---------- theme / email settings ----------

const PRESETS: { key: Theme["preset"]; name: string; desc: string }[] = [
  { key: "minimal", name: "Minimal", desc: "Clean & product-led" },
  { key: "bold", name: "Bold", desc: "Big type, color" },
  { key: "editorial", name: "Editorial", desc: "Serif, warm paper" },
  { key: "playful", name: "Playful", desc: "Round & friendly" },
];

function PresetSwatch({ k, brand }: { k: Theme["preset"]; brand: Brand }) {
  const p = brand.primaryColor;
  const common = "h-full w-full rounded-md p-2 flex flex-col gap-1";
  if (k === "bold")
    return <div className={common} style={{ background: p }}><div className="h-2 w-10 rounded-sm bg-white/90" /><div className="h-2 w-7 rounded-sm bg-white/60" /><div className="mt-auto h-2.5 w-8 rounded-full bg-white" /></div>;
  if (k === "editorial")
    return <div className={common} style={{ background: "#F3EDE3" }}><div className="font-serif text-[13px] leading-none text-zinc-800">Aa</div><div className="h-1 w-12 rounded-sm bg-zinc-300" /><div className="h-1 w-9 rounded-sm bg-zinc-300" /></div>;
  if (k === "playful")
    return <div className={common} style={{ background: `color-mix(in srgb, ${p} 12%, white)` }}><div className="h-2 w-9 rounded-full" style={{ background: p }} /><div className="h-1.5 w-11 rounded-full bg-zinc-300" /><div className="mt-auto h-2.5 w-8 rounded-full" style={{ background: p }} /></div>;
  return <div className={cx(common, "bg-white ring-1 ring-inset ring-zinc-200")}><div className="h-2 w-10 rounded-sm bg-zinc-800" /><div className="h-1 w-12 rounded-sm bg-zinc-200" /><div className="mt-auto h-2.5 w-8 rounded" style={{ background: p }} /></div>;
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

export function ThemeInspector({ doc, brand, onTheme, onMeta }: { doc: EmailDoc; brand: Brand; onTheme: (p: Partial<Theme>) => void; onMeta: (p: { subject?: string; preheader?: string }) => void }) {
  const t = doc.theme;
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-zinc-200/80 px-4 py-3">
        <div className="text-[13px] font-semibold text-zinc-900">Email</div>
        <div className="text-[11.5px] text-zinc-400">Click any section in the preview to edit it</div>
      </div>
      <div className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-4 py-4">
        <div className="space-y-3">
          <Field label="Subject line" right={<span className={cx("text-[11px] tabular-nums", doc.subject.length > 60 ? "text-amber-600" : "text-zinc-400")}>{doc.subject.length}</span>}>
            <CommitInput value={doc.subject} onCommit={(subject) => onMeta({ subject })} />
          </Field>
          <Field label="Preview text" hint="Shown after the subject in the inbox.">
            <CommitInput value={doc.preheader} onCommit={(preheader) => onMeta({ preheader })} multiline rows={2} />
          </Field>
        </div>

        <div>
          <div className="mb-2 text-[12px] font-medium text-zinc-600">Style</div>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button key={p.key} onClick={() => onTheme({ preset: p.key, ...(p.key === "editorial" ? { headingFont: "serif" } : p.key !== t.preset && t.headingFont === "serif" ? { headingFont: "sans" } : {}) })}
                className={cx("rounded-xl border p-1.5 text-left transition", t.preset === p.key ? "border-brand-500 ring-2 ring-brand-500/25" : "border-zinc-200 hover:border-zinc-300")}>
                <div className="h-14"><PresetSwatch k={p.key} brand={brand} /></div>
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
          <div className="grid grid-cols-2 gap-2">
            <Field label="Headings">
              <select className={inputCls} value={t.headingFont} onChange={(e) => onTheme({ headingFont: e.target.value as Theme["headingFont"] })}>
                <option value="sans">Sans (Inter)</option><option value="serif">Serif (Fraunces)</option><option value="mono">Mono</option>
              </select>
            </Field>
            <Field label="Body">
              <select className={inputCls} value={t.bodyFont} onChange={(e) => onTheme({ bodyFont: e.target.value as Theme["bodyFont"] })}>
                <option value="sans">Sans (Inter)</option><option value="serif">Serif (Fraunces)</option><option value="mono">Mono</option>
              </select>
            </Field>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="text-[12px] font-medium text-zinc-600">Colors for this email</div>
          <ColorRow label="Primary" value={t.primaryColor} fallback={brand.primaryColor} onChange={(primaryColor) => onTheme({ primaryColor })} />
          <ColorRow label="Accent" value={t.accentColor} fallback={brand.accentColor} onChange={(accentColor) => onTheme({ accentColor })} />
          <ColorRow label="Page background" value={t.canvasColor} fallback={brand.canvasColor} onChange={(canvasColor) => onTheme({ canvasColor })} />
        </div>
      </div>
    </div>
  );
}
