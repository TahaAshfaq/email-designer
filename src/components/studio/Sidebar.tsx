"use client";

import {
  ArrowDown, ArrowUp, BarChart3, CalendarDays, Copy, GripVertical, Heading1, ImageIcon, LayoutGrid, LayoutTemplate,
  Megaphone, Minus, MoreHorizontal, PanelBottom, PenLine, Plus, Quote, ShoppingBag, Sparkles, Trash2, Type, X,
} from "lucide-react";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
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
    <Popover width={220} side="top" trigger={children}>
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

const MENU_W = 184;
const MENU_H = 172;

/**
 * The ⋯ menu for one section row. Positioned `fixed` so the outline's scroll box
 * can't clip it; it opens upward when there isn't room below.
 */
function RowMenu({ anchorEl, index, count, onMove, onDuplicate, onDelete, onClose }: {
  anchorEl: HTMLElement;
  index: number;
  count: number;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && !anchorEl.contains(e.target as Node) && onClose();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    // Close only when something that moves the anchor scrolls (the outline list), not the canvas.
    const scroll = (e: Event) => {
      const t = e.target;
      if (t === document || (t instanceof Node && t.contains(anchorEl))) onClose();
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", onClose);
    document.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", onClose);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [onClose, anchorEl]);
  const anchor = anchorEl.getBoundingClientRect();
  const below = anchor.bottom + 4 + MENU_H <= window.innerHeight;
  const top = below ? anchor.bottom + 4 : anchor.top - 4 - MENU_H;
  const left = Math.max(8, anchor.right - MENU_W);
  const item = (label: string, icon: ReactNode, act: () => void, opts: { disabled?: boolean; danger?: boolean } = {}) => (
    <button
      role="menuitem"
      disabled={opts.disabled}
      onClick={(e) => { e.stopPropagation(); act(); onClose(); }}
      className={cx(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors disabled:pointer-events-none disabled:opacity-40",
        opts.danger ? "text-red-600 hover:bg-red-50" : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900",
      )}
    >
      <span className={opts.danger ? "text-red-500" : "text-zinc-400"}>{icon}</span>
      {label}
    </button>
  );
  return (
    <div
      ref={ref}
      role="menu"
      style={{ position: "fixed", top, left, width: MENU_W }}
      onClick={(e) => e.stopPropagation()}
      className="rise z-[60] rounded-xl border border-zinc-200 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,.18),0_2px_6px_rgba(0,0,0,.05)]"
    >
      {item("Move up", <ArrowUp size={15} />, () => onMove(-1), { disabled: index === 0 })}
      {item("Move down", <ArrowDown size={15} />, () => onMove(1), { disabled: index === count - 1 })}
      {item("Duplicate", <Copy size={15} />, onDuplicate)}
      <div className="mx-2 my-1 h-px bg-zinc-100" />
      {item("Delete", <Trash2 size={15} />, onDelete, { danger: true })}
    </div>
  );
}

export function Outline({
  doc, selectedId, onSelect, onMoveTo, onAdd, onMove, onDuplicate, onDelete,
}: {
  doc: EmailDoc;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMoveTo: (id: string, index: number) => void;
  onAdd: (t: SectionType) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ id: string; anchorEl: HTMLElement } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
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
            <button
              aria-label={`${SECTION_LABELS[s.type]} section actions`}
              aria-haspopup="menu"
              aria-expanded={menu?.id === s.id}
              onClick={(e) => {
                e.stopPropagation();
                const anchorEl = e.currentTarget;
                setMenu((m) => (m?.id === s.id ? null : { id: s.id, anchorEl }));
              }}
              className={cx(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-500 transition hover:bg-white hover:text-zinc-900 hover:shadow-sm focus-visible:opacity-100",
                menu?.id === s.id ? "bg-white text-zinc-900 opacity-100 shadow-sm" : "opacity-0 group-hover:opacity-100",
              )}
            >
              <MoreHorizontal size={15} />
            </button>
          </div>
        ))}
      </div>
      {menu && (() => {
        const i = doc.sections.findIndex((x) => x.id === menu.id);
        if (i < 0) return null;
        return (
          <RowMenu
            anchorEl={menu.anchorEl}
            index={i}
            count={doc.sections.length}
            onMove={(dir) => onMove(menu.id, dir)}
            onDuplicate={() => onDuplicate(menu.id)}
            onDelete={() => onDelete(menu.id)}
            onClose={closeMenu}
          />
        );
      })()}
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

const TIP_KEY = "aed.tip.sectionAi.v1";

const SUGGESTIONS = ["Make it more premium", "Shorten it by half", "Make the CTA more prominent", "Use fewer sections", "Make it warmer and more personal", "Try a bold, colorful style"];

export function AiPanel({ turns, busy, onSend, selectedLabel }: { turns: ChatTurn[]; busy: boolean; onSend: (t: string) => void; selectedLabel: string | null }) {
  const [v, setV] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length, busy]);
  // The "Ask AI to change this section" tip shows only until it is used or dismissed once.
  const [tipSeen, setTipSeen] = useState(() => {
    try { return localStorage.getItem(TIP_KEY) === "1"; } catch { return false; }
  });
  const dismissTip = () => {
    setTipSeen(true);
    try { localStorage.setItem(TIP_KEY, "1"); } catch {}
  };
  const send = (t: string) => {
    if (!t.trim() || busy) return;
    if (selectedLabel) dismissTip();
    onSend(t.trim());
    setV("");
  };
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
      {selectedLabel && !tipSeen && (
        <div className="rise mx-2.5 mb-2 rounded-xl border border-brand-200/70 bg-gradient-to-b from-brand-50/80 to-white p-2.5 shadow-[0_1px_2px_rgba(79,70,229,.06)]">
          <div className="flex items-start gap-2">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-brand-500" />
            <div className="flex-1 text-[12.5px] font-medium text-zinc-800">Ask AI to change this section</div>
            <button onClick={dismissTip} aria-label="Dismiss tip" className="-mr-1 -mt-0.5 flex h-5 w-5 items-center justify-center rounded text-zinc-400 hover:bg-white hover:text-zinc-700">
              <X size={13} />
            </button>
          </div>
          <p className="mt-1 pl-[22px] text-[11.5px] leading-relaxed text-zinc-500">With a section selected, what you type below changes only that section.</p>
          <div className="mt-2 flex flex-wrap gap-1 pl-[22px]">
            {["Make it shorter", "More premium", "Punchier headline", "Rewrite"].map((q) => (
              <button key={q} type="button" disabled={busy} onClick={() => send(q)}
                className="rounded-md bg-white px-2 py-1 text-[11.5px] font-medium text-zinc-600 ring-1 ring-zinc-200 transition hover:text-zinc-900 hover:ring-zinc-300 disabled:opacity-50">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(v); }} className="border-t border-zinc-200/80 p-2.5">
        {selectedLabel && <div className="mb-1.5 px-1 text-[11px] text-zinc-400">Editing: <span className="font-medium text-zinc-600">{selectedLabel}</span></div>}
        <div className="flex items-end gap-1.5 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,.03)] focus-within:border-brand-400 focus-within:ring-3 focus-within:ring-brand-500/15">
          <textarea
            value={v}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(v); } }}
            rows={2}
            placeholder={selectedLabel ? `Ask AI to change the ${selectedLabel.toLowerCase()}…` : "e.g. Make the headline more attention-grabbing"}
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
