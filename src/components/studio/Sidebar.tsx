"use client";

import {
  ArrowUp, BarChart3, CalendarDays, GripVertical, Heading1, ImageIcon, LayoutGrid, LayoutTemplate,
  Megaphone, Minus, PanelBottom, PenLine, Plus, Quote, ShoppingBag, Sparkles, Type,
} from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";
import { SECTION_LABELS, sectionSummary } from "@/lib/editor/ops";
import { EmailDoc, SectionType } from "@/lib/email/schema";
import { MenuItem, Popover, cx } from "../ui";

export const SECTION_ICONS: Record<SectionType, ReactNode> = {
  header: <LayoutTemplate size={14} />,
  hero: <Heading1 size={14} />,
  text: <Type size={14} />,
  features: <LayoutGrid size={14} />,
  cta: <Megaphone size={14} />,
  image: <ImageIcon size={14} />,
  stats: <BarChart3 size={14} />,
  quote: <Quote size={14} />,
  products: <ShoppingBag size={14} />,
  event: <CalendarDays size={14} />,
  divider: <Minus size={14} />,
  signature: <PenLine size={14} />,
  footer: <PanelBottom size={14} />,
};

const ADDABLE: SectionType[] = ["hero", "text", "features", "cta", "image", "stats", "quote", "products", "event", "divider", "signature", "header", "footer"];

export function AddSectionMenu({ onAdd, children }: { onAdd: (t: SectionType) => void; children: (open: () => void) => ReactNode }) {
  return (
    <Popover width={220} trigger={children}>
      {(close) => (
        <div className="scrollbar-thin max-h-[360px] overflow-y-auto">
          {ADDABLE.map((t) => (
            <MenuItem key={t} icon={SECTION_ICONS[t]} onClick={() => { onAdd(t); close(); }}>
              {SECTION_LABELS[t]}
            </MenuItem>
          ))}
        </div>
      )}
    </Popover>
  );
}

export function Outline({
  doc, selectedId, onSelect, onMoveTo, onAdd,
}: {
  doc: EmailDoc;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMoveTo: (id: string, index: number) => void;
  onAdd: (t: SectionType) => void;
}) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  return (
    <div className="flex h-full flex-col">
      <div className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto p-2">
        {doc.sections.map((s, i) => (
          <div
            key={s.id}
            draggable
            onDragStart={(e) => { setDrag(s.id); e.dataTransfer.effectAllowed = "move"; }}
            onDragEnd={() => { setDrag(null); setOver(null); }}
            onDragOver={(e) => { e.preventDefault(); setOver(i); }}
            onDrop={(e) => { e.preventDefault(); if (drag) onMoveTo(drag, i); setDrag(null); setOver(null); }}
            onClick={() => onSelect(s.id)}
            className={cx(
              "group relative flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 transition-colors",
              selectedId === s.id ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-zinc-100",
              drag === s.id && "opacity-40",
            )}
          >
            {over === i && drag && drag !== s.id && <div className="absolute inset-x-1 -top-[2px] h-[2px] rounded bg-brand-500" />}
            <GripVertical size={13} className="shrink-0 cursor-grab text-zinc-300 opacity-0 transition group-hover:opacity-100" />
            <span className={cx("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", selectedId === s.id ? "bg-white text-brand-600 shadow-sm" : "bg-zinc-100 text-zinc-500 group-hover:bg-white")}>
              {SECTION_ICONS[s.type]}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-medium text-zinc-800">{SECTION_LABELS[s.type]}</div>
              <div className="truncate text-[11.5px] text-zinc-400">{sectionSummary(s)}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-zinc-200/80 p-2">
        <AddSectionMenu onAdd={onAdd}>
          {(open) => (
            <button onClick={open} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-300 py-2 text-[12.5px] font-medium text-zinc-500 transition hover:border-zinc-400 hover:bg-white hover:text-zinc-800">
              <Plus size={14} /> Add section
            </button>
          )}
        </AddSectionMenu>
      </div>
    </div>
  );
}

export interface ChatTurn {
  role: "user" | "ai";
  text: string;
  error?: boolean;
}

const SUGGESTIONS = ["Make it more premium", "Shorten it by half", "Make the CTA more prominent", "Use fewer sections", "Make it warmer and more personal", "Try a bold, colorful style"];

export function AiPanel({ turns, busy, onSend, selectedLabel }: { turns: ChatTurn[]; busy: boolean; onSend: (t: string) => void; selectedLabel: string | null }) {
  const [v, setV] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length, busy]);
  const send = (t: string) => { if (!t.trim() || busy) return; onSend(t.trim()); setV(""); };
  return (
    <div className="flex h-full flex-col">
      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-3">
        {turns.length === 0 && (
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-zinc-800"><Sparkles size={13} className="text-brand-500" /> Refine with AI</div>
            <p className="text-[12px] leading-relaxed text-zinc-500">Describe a change in plain words. AI edits the existing design instead of starting over.</p>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} disabled={busy} className="rounded-md bg-zinc-50 px-2 py-1 text-[11.5px] font-medium text-zinc-600 ring-1 ring-zinc-200 transition hover:bg-white hover:text-zinc-900">{s}</button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={cx("rise flex", t.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cx("max-w-[88%] rounded-2xl px-3 py-2 text-[12.5px] leading-relaxed",
              t.role === "user" ? "rounded-br-md bg-zinc-900 text-white" : t.error ? "rounded-bl-md bg-red-50 text-red-700 ring-1 ring-red-100" : "rounded-bl-md bg-white text-zinc-700 ring-1 ring-zinc-200")}>
              {t.text}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 px-1 text-[12px] text-zinc-500">
            <span className="flex gap-0.5"><span className="glow h-1.5 w-1.5 rounded-full bg-brand-500" /><span className="glow h-1.5 w-1.5 rounded-full bg-brand-500 [animation-delay:.2s]" /><span className="glow h-1.5 w-1.5 rounded-full bg-brand-500 [animation-delay:.4s]" /></span>
            Designing…
          </div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(v); }} className="border-t border-zinc-200/80 p-2.5">
        {selectedLabel && <div className="mb-1.5 px-1 text-[11px] text-zinc-400">Editing: <span className="font-medium text-zinc-600">{selectedLabel}</span></div>}
        <div className="flex items-end gap-1.5 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,.03)] focus-within:border-brand-400 focus-within:ring-3 focus-within:ring-brand-500/15">
          <textarea
            value={v}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(v); } }}
            rows={2}
            placeholder="e.g. Make the headline more attention-grabbing"
            className="max-h-32 flex-1 resize-none bg-transparent px-1.5 py-1 text-[13px] placeholder:text-zinc-400 focus:outline-none"
          />
          <button type="submit" disabled={!v.trim() || busy} aria-label="Send"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white transition hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400">
            <ArrowUp size={15} />
          </button>
        </div>
      </form>
    </div>
  );
}
