"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FONTS, FONT_CATEGORIES, getFont, googleFontsUrl } from "@/lib/email/fonts";
import { cx } from "./ui";

/** Loads every Google font once, only the glyphs needed to draw their names. */
function usePreviewFonts() {
  useEffect(() => {
    if (document.getElementById("font-picker-previews")) return;
    const chars = [...new Set(FONTS.map((f) => f.name).join("") + "Brand fontSame as body()")].join("");
    const href = googleFontsUrl(FONTS.map((f) => f.id), { text: chars });
    if (!href) return;
    const link = document.createElement("link");
    link.id = "font-picker-previews";
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  }, []);
}

/**
 * Pick a font from the shared list. With `brandFont`, a "Brand font" option (value null) is
 * offered first, for per-email overrides that fall back to the brand.
 */
export function FontPicker({
  value, onChange, brandFont, label, nullLabel = "Brand font",
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  brandFont?: string;
  label: string;
  /** Wording for the "use the fallback font" option (value null). */
  nullLabel?: string;
}) {
  usePreviewFonts();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const shown = value ? getFont(value) : brandFont ? getFont(brandFont) : getFont("inter");
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    return FONT_CATEGORIES.map((c) => ({
      c,
      fonts: FONTS.filter((f) => f.category === c && (!term || f.name.toLowerCase().includes(term))),
    })).filter((g) => g.fonts.length);
  }, [q]);

  const pick = (id: string | null) => {
    onChange(id);
    setOpen(false);
    setQ("");
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-[34px] w-full items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 text-left shadow-[0_1px_2px_rgba(0,0,0,.03)] transition hover:border-zinc-300"
      >
        <span className="truncate text-[14px] text-zinc-900" style={{ fontFamily: shown.stack }}>
          {value === null && brandFont ? `${nullLabel} (${shown.name})` : shown.name}
        </span>
        <ChevronDown size={14} className={cx("shrink-0 text-zinc-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="rise absolute left-0 right-0 top-full z-50 mt-1.5 min-w-[220px] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_12px_32px_-8px_rgba(0,0,0,.18),0_2px_6px_rgba(0,0,0,.05)]">
          <div className="flex items-center gap-2 border-b border-zinc-100 px-2.5 py-2">
            <Search size={14} className="text-zinc-400" />
            <input
              ref={search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search fonts"
              className="w-full bg-transparent text-[13px] placeholder:text-zinc-400 focus:outline-none"
            />
          </div>
          <div role="listbox" aria-label={label} className="scrollbar-thin max-h-[300px] overflow-y-auto p-1">
            {brandFont && !q && (
              <Option selected={value === null} onClick={() => pick(null)} stack={getFont(brandFont).stack}>
                {nullLabel} ({getFont(brandFont).name})
              </Option>
            )}
            {groups.map((g) => (
              <div key={g.c}>
                <div className="px-2.5 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-400">{g.c}</div>
                {g.fonts.map((f) => (
                  <Option key={f.id} selected={value === f.id} onClick={() => pick(f.id)} stack={f.stack}>
                    {f.name}
                  </Option>
                ))}
              </div>
            ))}
            {!groups.length && <div className="px-3 py-6 text-center text-[12.5px] text-zinc-400">No fonts match “{q}”</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function Option({ selected, onClick, stack, children }: { selected: boolean; onClick: () => void; stack: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onClick}
      className={cx("flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[15px] transition", selected ? "bg-brand-50 text-brand-700" : "text-zinc-800 hover:bg-zinc-100")}
      style={{ fontFamily: stack }}
    >
      {children}
      {selected && <Check size={14} className="shrink-0" />}
    </button>
  );
}
