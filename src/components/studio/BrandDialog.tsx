"use client";

/* eslint-disable @next/next/no-img-element -- user-supplied logo previews */
import { ImageUp, Loader2, Moon, Plus, Sun, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FontPicker } from "@/components/FontPicker";
import { isHex } from "@/lib/email/defaults";
import { getFont } from "@/lib/email/fonts";
import { Brand, Gradient } from "@/lib/email/schema";
import { Button, Field, IconButton, Segmented, cx, inputCls } from "../ui";
import { signedOutRedirect } from "@/lib/auth/client";

type Mode = "light" | "dark";
type TokenKey = "primaryColor" | "secondaryColor" | "accentColor" | "canvasColor" | "inkColor" | "surfaceColor";

const TOKENS: { key: TokenKey; name: string; usage: string; darkOnly?: boolean; optional?: boolean }[] = [
  { key: "primaryColor", name: "Primary", usage: "Buttons, links and solid brand bands" },
  { key: "secondaryColor", name: "Secondary", usage: "Tinted section backgrounds", optional: true },
  { key: "accentColor", name: "Accent", usage: "Small highlights and badges", optional: true },
  { key: "canvasColor", name: "Page background", usage: "Behind the email card" },
  { key: "surfaceColor", name: "Card background", usage: "The email itself in dark mode", darkOnly: true },
  { key: "inkColor", name: "Text", usage: "Headings and body text" },
];

/** One editable colour token: swatch picker + hex field. */
/** An optional colour the brand doesn't use: shown as "Not used", with Add. */
function UnusedRow({ name, usage, onAdd }: { name: string; usage: string; onAdd: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
      <span className="h-8 w-8 shrink-0 rounded-lg border-2 border-dashed border-zinc-300" />
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium text-zinc-500">{name} <span className="font-normal text-zinc-400">· not used</span></div>
        <div className="truncate text-[11.5px] text-zinc-400">{usage}. Your primary is used instead.</div>
      </div>
      <Button size="sm" variant="secondary" onClick={onAdd}>+ Add</Button>
    </div>
  );
}

/** The brand gradient: 2–3 colour stops and an angle. */
function GradientEditor({ value, onChange }: { value: Gradient; onChange: (g: Gradient) => void }) {
  const css = `linear-gradient(${value.angle}deg, ${value.stops.join(", ")})`;
  return (
    <div className="ml-11 mt-1 rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-100">
      <div className="h-8 rounded-lg ring-1 ring-zinc-900/10" style={{ background: css }} />
      <div className="mt-3 flex items-center gap-2">
        {value.stops.map((c, i) => (
          <label key={i} className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-lg ring-1 ring-zinc-900/10" style={{ background: c }} title={`Stop ${i + 1}`}>
            <input type="color" value={c} aria-label={`Gradient stop ${i + 1}`} className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(e) => onChange({ ...value, stops: value.stops.map((x, j) => (j === i ? e.target.value : x)) })} />
          </label>
        ))}
        {value.stops.length < 3 ? (
          <Button size="sm" variant="ghost" onClick={() => onChange({ ...value, stops: [...value.stops, value.stops[value.stops.length - 1]!] })}>+ Stop</Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => onChange({ ...value, stops: value.stops.slice(0, 2) })}>− Stop</Button>
        )}
        <label className="ml-auto flex items-center gap-2 text-[12px] text-zinc-500">
          Angle
          <input type="range" min={0} max={360} step={15} value={value.angle} aria-label="Gradient angle" onChange={(e) => onChange({ ...value, angle: +e.target.value })} className="w-24 accent-brand-600" />
          <span className="w-9 tabular-nums">{value.angle}°</span>
        </label>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-zinc-400">Used on buttons and brand-color bands. Email apps that can&apos;t show gradients get your solid primary.</p>
    </div>
  );
}

function TokenRow({ name, usage, value, onChange, onRemove }: { name: string; usage: string; value: string; onChange: (v: string) => void; onRemove?: () => void }) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
  }
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-zinc-50">
      <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-zinc-900/10" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${name} colour`} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium text-zinc-800">{name}</div>
        <div className="truncate text-[11.5px] text-zinc-500">{usage}</div>
      </div>
      <input
        value={text}
        aria-label={`${name} hex value`}
        onChange={(e) => { setText(e.target.value); if (isHex(e.target.value)) onChange(e.target.value); }}
        onBlur={() => setText(value)}
        className="w-[92px] rounded-lg border border-zinc-200 bg-white px-2 py-1.5 font-mono text-[12px] uppercase text-zinc-700 focus:border-brand-400 focus:outline-none focus:ring-3 focus:ring-brand-500/15"
      />
      {onRemove && <IconButton label={`Stop using ${name.toLowerCase()}`} onClick={onRemove}><Trash2 size={13} /></IconButton>}
    </div>
  );
}

/** A tiny email built from the tokens, so their roles are visible while editing. */
function TokenPreview({ b, mode }: { b: Brand; mode: Mode }) {
  const c = mode === "dark"
    ? { ...b.dark }
    : { primaryColor: b.primaryColor, secondaryColor: b.secondaryColor ?? b.primaryColor, accentColor: b.accentColor ?? b.primaryColor, canvasColor: b.canvasColor, inkColor: b.inkColor, surfaceColor: "#FFFFFF" };
  if (mode === "dark") { if (!b.secondaryColor) c.secondaryColor = c.primaryColor; if (!b.accentColor) c.accentColor = c.primaryColor; }
  const fill = b.gradient ? `linear-gradient(${b.gradient.angle}deg, ${b.gradient.stops.join(", ")})` : c.primaryColor;
  return (
    <div className="rounded-xl p-3 ring-1 ring-zinc-900/5" style={{ background: c.canvasColor }}>
      <div className="overflow-hidden rounded-lg" style={{ background: c.surfaceColor }}>
        <div className="px-4 pb-3 pt-4">
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ background: c.accentColor, color: "#18181b" }}>
            New
          </div>
          <div className="text-[15px] font-semibold leading-snug" style={{ color: c.inkColor, fontFamily: getFont(b.headingFont).stack }}>Your headline here</div>
          <div className="mt-1 text-[11.5px] opacity-75" style={{ color: c.inkColor, fontFamily: getFont(b.bodyFont).stack }}>A line of body text in your brand voice.</div>
          <span className="mt-2.5 inline-block rounded-md px-2.5 py-1 text-[11px] font-semibold text-white" style={{ background: fill, fontFamily: getFont(b.buttonFont ?? b.bodyFont).stack }}>Get started</span>
        </div>
        <div className="px-4 py-2 text-[10.5px]" style={{ background: `color-mix(in srgb, ${c.secondaryColor} ${mode === "dark" ? 18 : 12}%, ${c.surfaceColor})`, color: c.inkColor }}>
          Tinted section
        </div>
      </div>
    </div>
  );
}

function LogoField({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setErr(null);
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", f);
      const res = await fetch("/api/upload", { method: "POST", body });
      if (signedOutRedirect(res)) return;
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      onChange(json.url);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium text-zinc-600">Logo</div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}
        className={cx("flex items-center gap-3 rounded-xl border border-dashed p-3 transition", drag ? "border-brand-400 bg-brand-50/60" : "border-zinc-300 bg-zinc-50/60")}
      >
        <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-zinc-200">
          {busy ? <Loader2 size={18} className="animate-spin text-zinc-400" /> : value ? <img src={value} alt="Logo preview" className="max-h-12 max-w-[88px] object-contain" /> : <ImageUp size={18} className="text-zinc-300" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => file.current?.click()}>
              <ImageUp size={14} /> {value ? "Replace image" : "Upload image"}
            </Button>
            {value && (
              <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
                <Trash2 size={13} /> Remove
              </Button>
            )}
          </div>
          <p className="mt-1.5 text-[11.5px] text-zinc-500">PNG or JPG, up to 2 MB. Drag a file here, or paste a link below.</p>
        </div>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <input className={cx(inputCls, "mt-2")} style={{ fontFamily: "var(--font-poppins), var(--font-inter), sans-serif" }} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} placeholder="https://…/logo.png" aria-label="Logo URL" />
      {err && <p className="mt-1.5 text-[12px] text-red-600">{err}</p>}
    </div>
  );
}

export function BrandDialog({ brand, onSave, onClose }: { brand: Brand; onSave: (b: Brand) => void; onClose: () => void }) {
  const [b, setB] = useState<Brand>(brand);
  const [mode, setMode] = useState<Mode>("light");
  const [showButtonFont, setShowButtonFont] = useState(brand.buttonFont !== null);
  const set = <K extends keyof Brand>(k: K, v: Brand[K]) => setB((x) => ({ ...x, [k]: v }));
  const setToken = (k: TokenKey, v: string) =>
    setB((x) => (mode === "dark" ? { ...x, dark: { ...x.dark, [k]: v } } : k === "surfaceColor" ? x : { ...x, [k]: v }));
  const tokenValue = (k: TokenKey): string => (mode === "dark" ? b.dark[k] : k === "surfaceColor" ? "#FFFFFF" : (b[k] ?? b.primaryColor));
  // Optional roles (secondary, accent) exist for the whole brand: removing one removes it in dark mode too.
  const roleUsed = (k: TokenKey) => (k === "secondaryColor" || k === "accentColor" ? b[k] !== null : true);
  const setRole = (k: "secondaryColor" | "accentColor", on: boolean) =>
    setB((x) => ({ ...x, [k]: on ? (k === "secondaryColor" ? "#8B5CF6" : "#F59E0B") : null }));

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/30 p-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="brand-title"
        className="rise flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,.4)] ring-1 ring-zinc-200">
        <div className="flex items-start justify-between border-b border-zinc-100 px-5 py-4">
          <div>
            <h2 id="brand-title" className="text-[16px] font-semibold tracking-[-0.01em] text-zinc-900">Your Brand Identity</h2>
            <p className="text-[12.5px] text-zinc-500">Set it once. Every email uses these colors, fonts and voice.</p>
          </div>
          <IconButton label="Close" onClick={onClose}><X size={16} /></IconButton>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-1 dash-sep [&>*]:py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name"><input className={inputCls} value={b.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Website"><input className={inputCls} value={b.website ?? ""} onChange={(e) => set("website", e.target.value || null)} placeholder="https://" /></Field>
          </div>

          <LogoField value={b.logoUrl} onChange={(v) => set("logoUrl", v)} />

          {/* colour tokens */}
          <section>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-semibold text-zinc-800">Colors</div>
                <div className="text-[11.5px] text-zinc-500">{mode === "light" ? "Used in every email." : "Used when someone reads your email in dark mode."}</div>
              </div>
              {b.darkEnabled ? (
                <div className="w-[176px]">
                  <Segmented value={mode} onChange={setMode} options={[
                    { value: "light", label: <><Sun size={13} /> Light</> },
                    { value: "dark", label: <><Moon size={13} /> Dark</> },
                  ]} />
                </div>
              ) : (
                <button type="button" onClick={() => { set("darkEnabled", true); setMode("dark"); }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,.03)] transition hover:border-zinc-300 hover:text-zinc-900">
                  <Moon size={13} /> Set up dark mode
                </button>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <div className="space-y-0.5">
                {TOKENS.filter((t) => mode === "dark" || !t.darkOnly).map((t) => {
                  const optional = t.optional && (t.key === "secondaryColor" || t.key === "accentColor") ? t.key : null;
                  if (optional && !roleUsed(t.key)) {
                    return mode === "dark" ? null : <UnusedRow key={`${mode}-${t.key}`} name={t.name} usage={t.usage} onAdd={() => setRole(optional, true)} />;
                  }
                  return (
                    <div key={`${mode}-${t.key}`}>
                      <TokenRow name={t.name} usage={t.usage} value={tokenValue(t.key)} onChange={(v) => setToken(t.key, v)}
                        onRemove={optional && mode === "light" ? () => setRole(optional, false) : undefined} />
                      {t.key === "primaryColor" && mode === "light" && (
                        <div className="ml-11 flex items-center gap-2 pb-1">
                          <button type="button" role="switch" aria-checked={!!b.gradient} aria-label="Use a gradient for the primary"
                            onClick={() => setB((x) => ({ ...x, gradient: x.gradient ? null : { angle: 135, stops: [x.primaryColor, x.accentColor ?? x.secondaryColor ?? "#EC4899"] } }))}
                            className={cx("relative h-[18px] w-[30px] shrink-0 rounded-full transition-colors", b.gradient ? "bg-brand-500" : "bg-zinc-200")}>
                            <span className={cx("absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-all", b.gradient ? "left-[14px]" : "left-[2px]")} />
                          </button>
                          <span className="text-[12px] text-zinc-600">Gradient</span>
                        </div>
                      )}
                      {t.key === "primaryColor" && mode === "light" && b.gradient && (
                        <GradientEditor value={b.gradient} onChange={(g) => setB((x) => ({ ...x, gradient: g }))} />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="sm:pt-1.5">
                <TokenPreview b={b} mode={mode} />
                <p className="mt-2 text-[11px] leading-snug text-zinc-400">Preview of your {mode} colors.</p>
                {mode === "dark" && (
                  <button type="button" onClick={() => { set("darkEnabled", false); setMode("light"); }}
                    className="mt-2 text-[11.5px] font-medium text-zinc-500 transition hover:text-red-600">
                    Remove dark mode
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* fonts */}
          <section className="grid gap-4 sm:grid-cols-2">
            <Field label="Heading font"><FontPicker label="Heading font" value={b.headingFont} onChange={(v) => v && set("headingFont", v)} /></Field>
            <Field label="Body font"><FontPicker label="Body font" value={b.bodyFont} onChange={(v) => v && set("bodyFont", v)} /></Field>
            {/* Button font is optional: hidden until asked for; without it buttons use the body font. */}
            {showButtonFont ? (
              <Field
                label="Button font"
                right={
                  <button type="button" aria-label="Remove button font" onClick={() => { set("buttonFont", null); setShowButtonFont(false); }}
                    className="text-[11.5px] font-medium text-zinc-500 transition hover:text-red-600">
                    Remove
                  </button>
                }
              >
                <FontPicker label="Button font" value={b.buttonFont} brandFont={b.bodyFont} nullLabel="Same as body" onChange={(v) => set("buttonFont", v)} />
              </Field>
            ) : (
              <div className="sm:col-span-2">
                <button type="button" onClick={() => setShowButtonFont(true)}
                  className="-mt-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[12.5px] font-medium text-brand-600 transition hover:bg-brand-50 hover:text-brand-700">
                  <Plus size={13} /> Add a button font
                </button>
              </div>
            )}
          </section>

          <div className="space-y-4">
            <Field label="Tone of voice" hint="How your brand sounds. AI follows this in every email.">
              <textarea className={inputCls} rows={3} value={b.voice} onChange={(e) => set("voice", e.target.value)} />
            </Field>
            <Field label="Postal address" hint="Shown in marketing email footers (required by anti-spam laws).">
              <input className={inputCls} value={b.address ?? ""} onChange={(e) => set("address", e.target.value || null)} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave(b)} disabled={!b.name.trim()}>Save brand</Button>
        </div>
      </div>
    </div>
  );
}
