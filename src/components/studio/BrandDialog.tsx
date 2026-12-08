"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { isHex } from "@/lib/email/defaults";
import { Brand } from "@/lib/email/schema";
import { Button, Field, IconButton, Segmented, inputCls } from "../ui";

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
  }
  return (
    <Field label={label}>
      <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white p-1 pr-2 shadow-[0_1px_2px_rgba(0,0,0,.03)]">
        <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-zinc-900/10" style={{ background: value }}>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <input value={text} onChange={(e) => { setText(e.target.value); if (isHex(e.target.value)) onChange(e.target.value); }}
          className="w-full bg-transparent font-mono text-[12px] uppercase text-zinc-700 focus:outline-none" />
      </div>
    </Field>
  );
}

export function BrandDialog({ brand, onSave, onClose }: { brand: Brand; onSave: (b: Brand) => void; onClose: () => void }) {
  const [b, setB] = useState<Brand>(brand);
  const set = <K extends keyof Brand>(k: K, v: Brand[K]) => setB((x) => ({ ...x, [k]: v }));
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/30 p-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className="rise flex max-h-[90vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,.4)] ring-1 ring-zinc-200">
        <div className="flex items-start justify-between border-b border-zinc-100 px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-zinc-900">Your Brand Identity</h2>
            <p className="text-[12.5px] text-zinc-500">Set it once. Every email uses these colors, fonts and voice.</p>
          </div>
          <IconButton label="Close" onClick={onClose}><X size={16} /></IconButton>
        </div>
        <div className="scrollbar-thin grid flex-1 gap-4 overflow-y-auto px-5 py-5 sm:grid-cols-2">
          <Field label="Company name"><input className={inputCls} value={b.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Website"><input className={inputCls} value={b.website ?? ""} onChange={(e) => set("website", e.target.value || null)} placeholder="https://" /></Field>
          <div className="sm:col-span-2">
            <Field label="Logo URL" hint="A public PNG or JPG link, ideally ~2× the display size. Leave empty to use a wordmark.">
              <div className="flex items-center gap-2">
                <input className={inputCls} value={b.logoUrl ?? ""} onChange={(e) => set("logoUrl", e.target.value || null)} placeholder="https://…/logo.png" />
                {b.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.logoUrl} alt="" className="h-9 max-w-[120px] rounded border border-zinc-200 bg-zinc-50 object-contain p-1" />
                )}
              </div>
            </Field>
          </div>
          <Color label="Primary color" value={b.primaryColor} onChange={(v) => set("primaryColor", v)} />
          <Color label="Accent color" value={b.accentColor} onChange={(v) => set("accentColor", v)} />
          <Color label="Text color" value={b.inkColor} onChange={(v) => set("inkColor", v)} />
          <Color label="Page background" value={b.canvasColor} onChange={(v) => set("canvasColor", v)} />
          <Field label="Heading font">
            <Segmented value={b.headingFont} onChange={(v) => set("headingFont", v)} options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Mono" }]} />
          </Field>
          <Field label="Body font">
            <Segmented value={b.bodyFont} onChange={(v) => set("bodyFont", v)} options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Mono" }]} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Tone of voice" hint="How your brand sounds. AI follows this in every email.">
              <textarea className={inputCls} rows={3} value={b.voice} onChange={(e) => set("voice", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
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
