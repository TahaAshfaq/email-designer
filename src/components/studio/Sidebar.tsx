"use client";

import {
  ArrowDown, ArrowUp, BarChart3, CalendarDays, Copy, GripVertical, Heading1, ImageIcon, LayoutGrid, LayoutTemplate,
  FileText, Link2, Loader2, Mail, Megaphone, Minus, MoreHorizontal, Paperclip, Upload, PanelBottom, PenLine, Plus, Quote, ShoppingBag, Sparkles, Trash2, Type, X,
} from "lucide-react";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { SECTION_LABELS, sectionSummary } from "@/lib/editor/ops";
import { EmailDoc, SectionType } from "@/lib/email/schema";
import { MenuItem, Popover, cx } from "../ui";
import { Attachment, AttachmentRef, VIDEO_LINK, classify, extOf, readFile, toRef, uploadImage, uploadVideo, videoFromLink } from "@/lib/editor/attachments";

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
  /** Thumbnails of what the user attached. */
  media?: { url: string | null; kind: "image" | "video" | "file"; name: string }[];
}

const SECTION_SUGGESTIONS = ["Make it shorter", "More premium", "Punchier headline", "Rewrite"];

const SUGGESTIONS = ["Make it more premium", "Shorten it by half", "Make the CTA more prominent", "Use fewer sections", "Make it warmer and more personal", "Try a bold, colorful style"];

export function AiPanel({ turns, busy, onSend, selectedLabel, selectedType = null, onClearSelection, brandColor = "#4F46E5" }: {
  turns: ChatTurn[]; busy: boolean; onSend: (t: string, attachments: AttachmentRef[]) => void; selectedLabel: string | null;
  selectedType?: SectionType | null; onClearSelection?: () => void; brandColor?: string;
}) {
  const [v, setV] = useState("");
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkV, setLinkV] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploading = atts.some((a) => a.status === "uploading");
  const ready = atts.filter((a) => a.status === "ready");

  const patchAtt = (id: string, p: Partial<Attachment>) => setAtts((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const addFiles = (files: FileList | File[]) => {
    for (const f of Array.from(files).slice(0, 6)) {
      const id = Math.random().toString(36).slice(2);
      const kind = classify(f);
      const ext = extOf(f.name) || "file";
      if (typeof kind !== "string") {
        setAtts((xs) => [...xs, { id, kind: "file" as const, name: f.name, preview: null, ext, status: "error" as const, error: kind.error }].slice(-6));
        continue;
      }
      const att: Attachment = { id, kind, name: f.name, preview: kind === "image" ? URL.createObjectURL(f) : null, ext, status: "uploading" };
      setAtts((xs) => [...xs, att].slice(-6));
      const job =
        kind === "file" ? readFile(f).then((r) => ({ url: r.url, text: r.text }))
        : kind === "video" ? uploadVideo(f, brandColor).then((r) => ({ url: r.url, link: r.link, preview: r.preview }))
        : uploadImage(f).then((r) => ({ url: r.url, width: r.width, height: r.height }));
      job
        .then((r) => patchAtt(id, { status: "ready", ...r }))
        .catch((e: Error) => patchAtt(id, { status: "error", error: e.message }));
    }
  };
  const addLink = (url: string) => {
    const id = Math.random().toString(36).slice(2);
    setAtts((xs) => [...xs, { id, kind: "video" as const, name: url, preview: null, status: "uploading" as const }].slice(-6));
    videoFromLink(url, brandColor)
      .then((r) => patchAtt(id, { status: "ready", url: r.url, link: r.link, preview: r.preview, name: r.title ?? url }))
      .catch((e: Error) => patchAtt(id, { status: "error", error: e.message }));
  };
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length, busy]);
  const send = (t: string) => {
    if (busy || uploading) return;
    const only = ready.length === 1 ? ready[0]!.kind : null;
    const text = t.trim() || (ready.length ? (only === "file" ? "Use the attached file for this." : `Use the attached ${only === "video" ? "video" : only === "image" ? "image" : "files"} here.`) : "");
    if (!text) return;
    onSend(text, ready.map(toRef));
    setV("");
    setAtts([]);
  };
  return (
    <div className="flex h-full flex-col">
      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-3">
        {/* One getting-started card: whole-email ideas by default, section ideas once a section is selected. */}
        {turns.length === 0 && (
          <div
            key={selectedLabel ? "section" : "email"}
            className={cx(
              "rise rounded-xl border p-3 transition-colors",
              selectedLabel ? "border-brand-200/70 bg-gradient-to-b from-brand-50/80 to-white shadow-[0_1px_2px_rgba(79,70,229,.06)]" : "border-zinc-200 bg-white",
            )}
          >
            <div className="mb-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-zinc-800">
              <Sparkles size={13} className="text-brand-500" /> {selectedLabel ? "Ask AI to change this section" : "Refine with AI"}
            </div>
            <p className="text-[12px] leading-relaxed text-zinc-500">
              {selectedLabel
                ? `What you type below changes only the ${selectedLabel.toLowerCase()}. Click outside it in the canvas to work on the whole email.`
                : "Describe a change in plain words. AI edits the existing design instead of starting over. Select a section to change just that part."}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {(selectedLabel ? SECTION_SUGGESTIONS : SUGGESTIONS).map((q) => (
                <button key={q} type="button" onClick={() => send(q)} disabled={busy}
                  className="rounded-md bg-white px-2 py-1 text-[11.5px] font-medium text-zinc-600 ring-1 ring-zinc-200 transition hover:text-zinc-900 hover:ring-zinc-300 disabled:opacity-50">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={cx("rise flex", t.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cx("max-w-[88%] rounded-2xl px-3 py-2 text-[12.5px] leading-relaxed",
              t.role === "user" ? "rounded-br-md bg-zinc-900 text-white" : t.error ? "rounded-bl-md bg-red-50 text-red-700 ring-1 ring-red-100" : "rounded-bl-md bg-white text-zinc-700 ring-1 ring-zinc-200")}>
              {t.media && t.media.length > 0 && (
                <div className="mb-1.5 flex flex-wrap gap-1">
                  {t.media.map((m, mi) =>
                    m.kind === "file" ? (
                      <span key={mi} className="inline-flex h-10 max-w-full items-center gap-1.5 rounded-md bg-white/10 px-2 text-[11.5px] ring-1 ring-white/20">
                        <FileText size={13} className="shrink-0 text-white/70" /><span className="truncate">{m.name}</span>
                      </span>
                    ) : (
                      <span key={mi} className="relative block h-10 w-10 overflow-hidden rounded-md ring-1 ring-white/20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.url ?? ""} alt="" className="h-full w-full object-cover" />
                      </span>
                    ),
                  )}
                </div>
              )}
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
      <form onSubmit={(e) => { e.preventDefault(); send(v); }} className="border-t border-zinc-200/80 p-2.5"
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } setDragging(false); }}>
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,video/quicktime,application/pdf,.pdf,.txt,.md,.csv,.tsv,.json,.html,.xml,.yaml,.yml,.doc,.docx,.ppt,.pptx,.xls,.xlsx" multiple hidden
          onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
        <div className={cx("relative rounded-xl border bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,.03)] focus-within:border-brand-400 focus-within:ring-3 focus-within:ring-brand-500/15", dragging ? "border-brand-400 ring-3 ring-brand-500/15" : "border-zinc-200")} data-dragging={dragging || undefined}>
          {dragging && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-xl bg-brand-50/90 text-[12.5px] font-medium text-brand-700">
              <span className="flex items-center gap-1.5"><Upload size={14} /> Drop images, videos or files</span>
            </div>
          )}

          {/* What the AI will change: the selected section, or the whole email. */}
          <div className="flex items-center gap-1.5 px-1 pb-1 pt-0.5">
            {selectedLabel ? (
              <span data-testid="ai-scope" className="inline-flex items-center gap-1 rounded-md bg-brand-50 py-0.5 pl-1.5 pr-0.5 text-[11.5px] font-medium text-brand-700 ring-1 ring-inset ring-brand-200">
                <span className="text-brand-500 [&_svg]:h-3 [&_svg]:w-3">{selectedType ? SECTION_ICONS[selectedType] : null}</span>
                {selectedLabel}
                {onClearSelection && (
                  <button type="button" onClick={onClearSelection} aria-label="Edit the whole email instead" title="Edit the whole email instead"
                    className="ml-0.5 grid h-4 w-4 place-items-center rounded text-brand-400 transition hover:bg-brand-100 hover:text-brand-700">
                    <X size={11} strokeWidth={2.5} />
                  </button>
                )}
              </span>
            ) : (
              <span data-testid="ai-scope" className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11.5px] font-medium text-zinc-600">
                <Mail size={12} className="text-zinc-400" /> Whole email
              </span>
            )}
          </div>
          {atts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-1 pb-1 pt-0.5" data-testid="ai-attachments">
              {atts.map((a) => (
                <div key={a.id} title={a.error ?? a.name}
                  className={cx("group relative h-12 w-12 overflow-hidden rounded-lg ring-1", a.status === "error" ? "bg-red-50 ring-red-200" : "bg-zinc-100 ring-zinc-200")}>
                  {a.preview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.preview} alt={a.name} className={cx("h-full w-full object-cover", a.status === "uploading" && "opacity-50")} />
                  )}
                  {a.kind === "file" && (
                    <span className={cx("absolute inset-0 flex flex-col items-center justify-center gap-0.5", a.status === "uploading" && "opacity-40")}>
                      <FileText size={16} className={a.status === "error" ? "text-red-400" : "text-zinc-500"} />
                      <span className={cx("max-w-[44px] truncate text-[8.5px] font-semibold uppercase tracking-wide", a.status === "error" ? "text-red-500" : "text-zinc-500")}>{a.ext}</span>
                    </span>
                  )}
                  {!a.preview && a.kind !== "file" && a.status !== "error" && <Link2 size={14} className="absolute inset-0 m-auto text-zinc-400" />}
                  {a.status === "uploading" && <Loader2 size={16} className="absolute inset-0 m-auto animate-spin text-zinc-600" />}
                  {a.status === "error" && a.kind !== "file" && <span className="absolute inset-0 grid place-items-center px-0.5 text-center text-[9px] font-medium leading-tight text-red-600">Failed</span>}
                  <button type="button" onClick={() => setAtts((xs) => xs.filter((x) => x.id !== a.id))} aria-label={`Remove ${a.name}`}
                    className="absolute right-0.5 top-0.5 grid h-4 w-4 place-items-center rounded-full bg-zinc-900/75 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100">
                    <X size={9} strokeWidth={3} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {atts.some((a) => a.status === "error") && (
            <div className="space-y-0.5 px-1 pb-1" data-testid="ai-attach-errors">
              {atts.filter((a) => a.status === "error").map((a) => (
                <div key={a.id} className="truncate text-[11px] text-red-600" title={`${a.name}: ${a.error}`}>
                  <span className="font-medium">{a.name}</span> · {a.error}
                </div>
              ))}
            </div>
          )}
          {linkOpen && (
            <div className="flex items-center gap-1 px-1 pb-1">
              <input autoFocus value={linkV} onChange={(e) => setLinkV(e.target.value)} placeholder="Paste a YouTube, Vimeo or Loom link"
                onKeyDown={(e) => {
                  if (e.key === "Escape") { setLinkOpen(false); setLinkV(""); }
                  if (e.key === "Enter") { e.preventDefault(); if (/^https?:\/\//.test(linkV.trim())) { addLink(linkV.trim()); setLinkV(""); setLinkOpen(false); } }
                }}
                className="h-7 flex-1 rounded-md bg-zinc-50 px-2 text-[12px] ring-1 ring-zinc-200 focus:outline-none focus:ring-brand-400" />
              <button type="button" disabled={!/^https?:\/\//.test(linkV.trim())} onClick={() => { addLink(linkV.trim()); setLinkV(""); setLinkOpen(false); }}
                className="h-7 rounded-md bg-zinc-900 px-2 text-[11.5px] font-medium text-white disabled:bg-zinc-200 disabled:text-zinc-400">Add</button>
            </div>
          )}
          <textarea
            value={v}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(v); } }}
            onPaste={(e) => {
              // Pasted images attach; a pasted video link becomes a video attachment.
              if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); return; }
              const t = e.clipboardData.getData("text").trim();
              if (VIDEO_LINK.test(t)) { e.preventDefault(); addLink(t); }
            }}
            rows={2}
            placeholder={selectedLabel ? `Ask AI to change the ${selectedLabel.toLowerCase()}…` : "Describe a change, or attach files…"}
            // Grows with the text up to a limit, then scrolls.
            className="scrollbar-thin block max-h-32 min-h-[44px] w-full resize-none bg-transparent px-1.5 py-1 text-[13px] leading-relaxed [field-sizing:content] placeholder:text-zinc-400 focus:outline-none"
          />
          {/* Toolbar: attach on the left, send on the right. */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <Popover side="top" align="left" width={200} trigger={(open, isOpen) => (
              <button type="button" onClick={open} aria-label="Attach images, video or files" title="Attach images, video or files" aria-expanded={isOpen}
                className={cx("flex h-7 items-center gap-1.5 rounded-lg px-2 text-[12px] font-medium transition", isOpen ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800")}>
                <Paperclip size={14} /> Attach
              </button>
            )}>
              {(close) => (
                <>
                  <MenuItem icon={<Upload size={14} />} onClick={() => { close(); fileInput.current?.click(); }}>Image, video or file</MenuItem>
                  <MenuItem icon={<Link2 size={14} />} onClick={() => { close(); setLinkOpen(true); }}>Video link</MenuItem>
                </>
              )}
            </Popover>
            <button type="submit" disabled={(!v.trim() && !ready.length) || busy || uploading} aria-label="Send"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white transition hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400">
              <ArrowUp size={15} />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
