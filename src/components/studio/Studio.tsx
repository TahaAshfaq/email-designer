"use client";

import {
  Check, ChevronDown, Code2, Download, Layers, Mail, Monitor, Redo2, Smartphone, Sparkles, Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  SECTION_LABELS, duplicateSection, removeByPath, insertSection, moveSection, moveSectionTo, removeSection, setByPath, updateSection,
} from "@/lib/editor/ops";
import { injectPreview } from "@/lib/editor/previewScript";
import { DEFAULT_BRAND, newSection, normalizeDoc } from "@/lib/email/defaults";
import { Brand, EmailDoc, Section, SectionType, Theme } from "@/lib/email/schema";
import { Template } from "@/lib/email/templates";
import { Button, IconButton, MenuItem, Popover, Toast, cx } from "../ui";
import { BrandDialog } from "./BrandDialog";
import { ConfirmRunDialog, PendingRun } from "./ConfirmRunDialog";
import { Canvas, Device } from "./Canvas";
import { Composer, ComposerInput } from "./Composer";
import { SectionInspector, ThemeInspector } from "./Inspector";
import { AiPanel, ChatTurn, Outline } from "./Sidebar";

const LS_BRAND = "aed.brand.v1";
const LS_DOC = "aed.doc.v1";

async function api<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({ error: "Unexpected response from the server." }));
  if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
  return json as T;
}

/** Floating panel look for the nav bar and both sidebars: they hover over the dotted canvas. */
const PANEL = "rounded-2xl border border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_-12px_rgba(0,0,0,.14)]";

/** Sidebars: rounded at the top, running off the bottom edge of the window. */
const SIDE_PANEL = "rounded-t-2xl border border-b-0 border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_-12px_rgba(0,0,0,.14)]";
/** Top of the sidebars: 12px margin + 48px nav bar + 12px gap. */
const PANEL_TOP = 72;
/** Room the canvas leaves around the email for the floating nav bar and sidebars. */
const CANVAS_INSET = { top: PANEL_TOP + 12, left: 12 + 264 + 24, right: 12 + 300 + 24, bottom: 48 };

const STEPS = ["Reading your brief", "Choosing a structure", "Writing the copy", "Applying your brand", "Polishing the details"];

function GeneratingState({ inset }: { inset: { top: number; left: number; right: number; bottom: number } }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex h-full justify-center overflow-hidden" style={{ paddingTop: inset.top, paddingLeft: inset.left, paddingRight: inset.right, paddingBottom: inset.bottom }}>
      <div className="relative w-[680px] shrink-0">
        <div className="rounded-xl bg-white p-10 shadow-[0_1px_2px_rgba(0,0,0,.06),0_20px_50px_-20px_rgba(0,0,0,.25)] ring-1 ring-zinc-900/5">
          <div className="skeleton mx-auto h-4 w-28 rounded" />
          <div className="skeleton mx-auto mt-10 h-9 w-4/5 rounded-lg" />
          <div className="skeleton mx-auto mt-3 h-9 w-3/5 rounded-lg" />
          <div className="skeleton mx-auto mt-6 h-4 w-2/3 rounded" />
          <div className="skeleton mx-auto mt-2 h-4 w-1/2 rounded" />
          <div className="skeleton mx-auto mt-8 h-11 w-40 rounded-full" />
          <div className="mt-14 grid grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => <div key={i}><div className="skeleton h-10 w-10 rounded-lg" /><div className="skeleton mt-4 h-4 w-3/4 rounded" /><div className="skeleton mt-2 h-3 w-full rounded" /><div className="skeleton mt-1.5 h-3 w-5/6 rounded" /></div>)}
          </div>
          <div className="skeleton mt-14 h-28 w-full rounded-xl" />
        </div>
        <div className="absolute left-1/2 top-[38%] w-[300px] -translate-x-1/2 rounded-2xl bg-white/95 p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,.35)] ring-1 ring-zinc-200 backdrop-blur">
          <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-zinc-900">
            <Sparkles size={14} className="glow text-brand-500" /> Designing your email
          </div>
          <ul className="space-y-2">
            {STEPS.map((s, i) => (
              <li key={s} className={cx("flex items-center gap-2 text-[12.5px] transition", i < step ? "text-zinc-400" : i === step ? "font-medium text-zinc-800" : "text-zinc-300")}>
                <span className={cx("flex h-4 w-4 items-center justify-center rounded-full", i < step ? "bg-emerald-500 text-white" : i === step ? "ring-2 ring-brand-500" : "ring-1 ring-zinc-200")}>
                  {i < step && <Check size={10} strokeWidth={3} />}
                  {i === step && <span className="glow h-1.5 w-1.5 rounded-full bg-brand-500" />}
                </span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function countChanged(a: EmailDoc, b: EmailDoc): number {
  const byId = new Map(a.sections.map((s) => [s.id, JSON.stringify(s)]));
  let n = Math.abs(a.sections.length - b.sections.length);
  for (const s of b.sections) if (byId.get(s.id) !== JSON.stringify(s)) n++;
  if (JSON.stringify(a.theme) !== JSON.stringify(b.theme) || a.subject !== b.subject) n++;
  return n;
}

export function Studio() {
  const [brand, setBrand] = useState<Brand>(DEFAULT_BRAND);
  const [hist, setHist] = useState<{ past: EmailDoc[]; present: EmailDoc | null; future: EmailDoc[] }>({ past: [], present: null, future: [] });
  const doc = hist.present;
  const [hydrated, setHydrated] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [leftTab, setLeftTab] = useState<"sections" | "ai">("ai");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState<"generate" | "edit" | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [brandOpen, setBrandOpen] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [pendingRun, setPendingRun] = useState<PendingRun | null>(null);
  const [aiInfo, setAiInfo] = useState<{ label: string; estimate: { generate: string; edit: string } } | null>(null);
  useEffect(() => {
    fetch("/api/generate").then((r) => r.json()).then(setAiInfo).catch(() => {});
  }, []);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = (m: string) => {
    setToast(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };

  // ---------- persistence ----------
  useEffect(() => {
    try {
      const b = localStorage.getItem(LS_BRAND);
      const parsedBrand = b ? { ...DEFAULT_BRAND, ...JSON.parse(b) } : DEFAULT_BRAND;
      setBrand(parsedBrand);
      const d = localStorage.getItem(LS_DOC);
      if (d) setHist({ past: [], present: normalizeDoc(JSON.parse(d), parsedBrand), future: [] });
    } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => { if (hydrated) localStorage.setItem(LS_BRAND, JSON.stringify(brand)); }, [brand, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    if (doc) localStorage.setItem(LS_DOC, JSON.stringify(doc));
    else localStorage.removeItem(LS_DOC);
  }, [doc, hydrated]);

  // ---------- history ----------
  const commit = useCallback((next: EmailDoc | ((d: EmailDoc) => EmailDoc)) => {
    setHist((h) => {
      if (!h.present) return h;
      const n = typeof next === "function" ? next(h.present) : next;
      if (n === h.present) return h;
      return { past: [...h.past.slice(-60), h.present], present: n, future: [] };
    });
  }, []);
  const replaceDoc = (d: EmailDoc | null) => setHist((h) => ({ past: h.present && d ? [...h.past, h.present] : [], present: d, future: [] }));
  const undo = useCallback(() => setHist((h) => (h.past.length && h.present ? { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future] } : h)), []);
  const redo = useCallback(() => setHist((h) => (h.future.length && h.present ? { past: [...h.past, h.present], present: h.future[0]!, future: h.future.slice(1) } : h)), []);

  // ---------- live render ----------
  const labels = useMemo(() => Object.fromEntries((doc?.sections ?? []).map((s) => [s.id, SECTION_LABELS[s.type]])), [doc]);
  const reqId = useRef(0);
  useEffect(() => {
    if (!doc) { setHtml(null); return; }
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const r = await api<{ html: string }>("/api/render", { doc, brand, editable: true });
        if (id === reqId.current) setHtml(injectPreview(r.html, labels, selectedId));
      } catch (e) {
        if (id === reqId.current) setError((e as Error).message);
      }
    }, 90);
    return () => clearTimeout(t);
    // selectedId deliberately excluded: selection is synced by postMessage, not a re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, brand, labels, renderTick]);

  // ---------- keyboard ----------
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement).isContentEditable) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (e.key === "Escape") setSelectedId(null);
      else if ((e.key === "Backspace" || e.key === "Delete") && selectedId) { commit((d) => removeSection(d, selectedId)); setSelectedId(null); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [undo, redo, selectedId, commit]);

  // ---------- AI ----------
  // Every Claude API call goes through here: the user confirms, and it runs exactly once.
  const confirmRun = (p: PendingRun) => setPendingRun(p);

  const generate = (input: ComposerInput) =>
    confirmRun({ action: "Design a new email", detail: input.prompt, model: aiInfo?.label ?? null, estimate: aiInfo?.estimate.generate ?? "varies by model", run: () => runGenerate(input) });

  const runGenerate = async (input: ComposerInput) => {
    setBusy("generate");
    setError(null);
    try {
      const r = await api<{ doc: EmailDoc }>("/api/generate", { mode: "generate", brand, input });
      replaceDoc(r.doc);
      setSelectedId(null);
      setTurns([{ role: "user", text: input.prompt }, { role: "ai", text: `Designed “${r.doc.subject}” with ${r.doc.sections.length} sections. Click anything to edit it, or tell me what to change.` }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const aiEdit = (instruction: string) => {
    if (!doc) return;
    const scope = selectedId ? doc.sections.find((s) => s.id === selectedId) : null;
    confirmRun({
      action: scope ? `Change the ${SECTION_LABELS[scope.type].toLowerCase()} section with AI` : "Change the email with AI",
      detail: instruction,
      model: aiInfo?.label ?? null,
      estimate: aiInfo?.estimate.edit ?? "varies by model",
      run: () => runAiEdit(instruction),
    });
  };

  const runAiEdit = async (instruction: string) => {
    if (!doc) return;
    setBusy("edit");
    setLeftTab("ai");
    const scope = selectedId ? doc.sections.find((s) => s.id === selectedId) : null;
    setTurns((t) => [...t, { role: "user", text: scope ? `${instruction} (${SECTION_LABELS[scope.type]})` : instruction }]);
    try {
      const r = await api<{ doc: EmailDoc }>("/api/generate", { mode: "edit", brand, doc, instruction, selectedId });
      const n = countChanged(doc, r.doc);
      commit(r.doc);
      if (selectedId && !r.doc.sections.some((s) => s.id === selectedId)) setSelectedId(null);
      setTurns((t) => [...t, { role: "ai", text: n ? `Done — updated ${n} ${n === 1 ? "part" : "parts"} of the email. Undo with ⌘Z if you don’t like it.` : "I didn’t find anything to change for that. Try being more specific?" }]);
    } catch (e) {
      setTurns((t) => [...t, { role: "ai", text: (e as Error).message, error: true }]);
    } finally {
      setBusy(null);
    }
  };

  // ---------- export ----------
  const exportHtml = async () => (await api<{ html: string; bytes: number; warnings: string[] }>("/api/render", { doc, brand, editable: false }));

  const copyHtml = async () => {
    const r = await exportHtml();
    await navigator.clipboard.writeText(r.html);
    flash("HTML copied");
  };
  const download = async () => {
    const r = await exportHtml();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([r.html], { type: "text/html" }));
    a.download = `${(doc?.subject ?? "email").replace(/[^\w-]+/g, "-").slice(0, 60).toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const copyForGmail = async () => {
    const r = await exportHtml();
    const body = r.html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? r.html;
    const tmp = document.createElement("div");
    tmp.innerHTML = body;
    await navigator.clipboard.write([
      new ClipboardItem({ "text/html": new Blob([body], { type: "text/html" }), "text/plain": new Blob([tmp.innerText], { type: "text/plain" }) }),
    ]);
    flash("Copied — paste into a new Gmail message");
  };

  // ---------- derived ----------
  const selected: Section | null = doc?.sections.find((s) => s.id === selectedId) ?? null;

  const addSection = (type: SectionType) => {
    const s = newSection(type, brand);
    commit((d) => insertSection(d, s, selectedId));
    setSelectedId(s.id);
  };

  const onTemplate = (t: Template) => {
    replaceDoc(t.build(brand));
    setSelectedId(null);
    setTurns([]);
  };

  if (!hydrated) return <div className="h-full" />;

  const editorVisible = !!doc || busy === "generate";

  return (
    <div className={cx("relative flex h-full flex-col", editorVisible ? "canvas-dots" : "bg-[#fafafa]")}>
      {/* top bar */}
      <header className={cx("z-40 flex h-12 shrink-0 items-center gap-2 px-3 backdrop-blur", editorVisible ? "absolute left-3 right-3 top-3" : "relative mx-3 mt-3", PANEL, "bg-white/90")}>
        <button onClick={() => { if (!doc || confirm("Start a new email? The current one will be cleared.")) { replaceDoc(null); setTurns([]); setSelectedId(null); setError(null); } }}
          className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-zinc-100">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white shadow-sm"><Mail size={13} strokeWidth={2.5} /></span>
          <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-zinc-900">Email Designer</span>
        </button>
        {doc && (
          <>
            <span className="text-zinc-300">/</span>
            <span className="max-w-[360px] truncate text-[13px] text-zinc-600" title={doc.subject}>{doc.subject}</span>
          </>
        )}
        <div className="flex-1" />
        {doc && (
          <>
            <div className="absolute left-1/2 hidden -translate-x-1/2 md:block">
              <div className="flex rounded-lg bg-zinc-100 p-0.5">
                {(["desktop", "mobile"] as const).map((d) => (
                  <button key={d} onClick={() => setDevice(d)}
                    className={cx("flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium transition",
                      device === d ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-zinc-500 hover:text-zinc-800")}>
                    {d === "desktop" ? <Monitor size={13} /> : <Smartphone size={13} />} {d === "desktop" ? "Desktop" : "Mobile"}
                  </button>
                ))}
              </div>
            </div>
            <IconButton label="Undo (⌘Z)" onClick={undo} disabled={!hist.past.length}><Undo2 size={15} /></IconButton>
            <IconButton label="Redo (⇧⌘Z)" onClick={redo} disabled={!hist.future.length}><Redo2 size={15} /></IconButton>
            <div className="mx-1 h-5 w-px bg-zinc-200" />
          </>
        )}
        <Button variant="ghost" onClick={() => setBrandOpen(true)}>
          <span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: brand.primaryColor }} /> {brand.name}
        </Button>
        {doc && (
          <Popover align="right" width={260} trigger={(open) => (
            <Button variant="primary" onClick={open}>Export <ChevronDown size={14} /></Button>
          )}>
            {(close) => (
              <>
                <MenuItem icon={<Mail size={15} />} onClick={() => { close(); copyForGmail().catch(() => flash("Couldn’t access the clipboard")); }}>Copy for Gmail</MenuItem>
                <MenuItem icon={<Code2 size={15} />} onClick={() => { close(); copyHtml().catch(() => flash("Couldn’t access the clipboard")); }}>Copy HTML</MenuItem>
                <MenuItem icon={<Download size={15} />} onClick={() => { close(); download(); }}>Download .html</MenuItem>
                <div className="mx-2.5 my-1 border-t border-zinc-100 pt-1.5 text-[11px] leading-snug text-zinc-400">Gmail drafts with one click are coming next.</div>
              </>
            )}
          </Popover>
        )}
      </header>

      {error && (
        <div className={cx("z-40 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2 text-[13px] text-red-700 shadow-sm", editorVisible ? "absolute left-1/2 top-[72px] max-w-[560px] -translate-x-1/2" : "mx-3 mt-3")}>
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-medium underline">Dismiss</button>
        </div>
      )}

      {!editorVisible ? (
        <main className="relative flex-1 overflow-hidden">
          <Composer brand={brand} busy={!!busy} onGenerate={generate} onTemplate={onTemplate} />
        </main>
      ) : (
        <main className="absolute inset-0">
          {/* left */}
          <aside className={cx("absolute bottom-0 left-3 z-30 flex w-[264px] flex-col overflow-hidden", SIDE_PANEL)} style={{ top: PANEL_TOP }}>
            <div className="flex gap-1 border-b border-zinc-200/80 p-2">
              {([["ai", <Sparkles key="s" size={13} />, "AI"], ["sections", <Layers key="l" size={13} />, "Sections"]] as const).map(([k, icon, label]) => (
                <button key={k} onClick={() => setLeftTab(k)}
                  className={cx("flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md text-[12.5px] font-medium transition",
                    leftTab === k ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,.06)] ring-1 ring-zinc-200" : "text-zinc-500 hover:text-zinc-800")}>
                  {icon} {label}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1">
              {doc && leftTab === "sections" && (
                <Outline
                  doc={doc}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onAdd={addSection}
                  onMoveTo={(id, i) => commit((d) => moveSectionTo(d, id, i))}
                  onMove={(id, dir) => commit((d) => moveSection(d, id, dir))}
                  onDuplicate={(id) => { const r = duplicateSection(doc, id); commit(r.doc); setSelectedId(r.newId); }}
                  onDelete={(id) => { commit((d) => removeSection(d, id)); if (selectedId === id) setSelectedId(null); }}
                />
              )}
              {doc && leftTab === "ai" && (
                <AiPanel turns={turns} busy={busy === "edit"} onSend={aiEdit} selectedLabel={selected ? SECTION_LABELS[selected.type] : null} />
              )}
            </div>
          </aside>

          {/* canvas */}
          {/* The canvas fills the whole window; the panels float over it and the email scrolls underneath them. */}
          <section className="absolute inset-0 z-0">
            {busy === "generate" ? (
              <GeneratingState inset={CANVAS_INSET} />
            ) : (
              <Canvas
                inset={CANVAS_INSET}
                html={html}
                device={device}
                selectedId={selectedId}
                busy={busy === "edit"}
                onSelect={setSelectedId}
                onEdit={(path, value) => commit((d) => setByPath(d, path, value))}
                onSet={(items) => commit((d) => items.reduce((acc, it) => setByPath(acc, it.path, it.value), d))}
                onRemove={(path) => commit((d) => removeByPath(d, path))}
                onRerender={() => setRenderTick((t) => t + 1)}
              />
            )}
          </section>

          {/* right */}
          <aside className={cx("absolute bottom-0 right-3 z-30 w-[300px] overflow-hidden", SIDE_PANEL)} style={{ top: PANEL_TOP }}>
            {doc && selected ? (
              <SectionInspector
                key={selected.id}
                section={selected}
                doc={doc}
                brand={brand}
                onPatch={(patch) => commit((d) => updateSection(d, selected.id, patch as Partial<Section>))}
              />
            ) : doc ? (
              <ThemeInspector
                doc={doc}
                brand={brand}
                onTheme={(p: Partial<Theme>) => commit((d) => ({ ...d, theme: { ...d.theme, ...p } }))}
                onMeta={(p) => commit((d) => ({ ...d, ...p }))}
              />
            ) : null}
          </aside>
        </main>
      )}

      {brandOpen && (
        <BrandDialog brand={brand} onClose={() => setBrandOpen(false)} onSave={(b) => { setBrand(b); setBrandOpen(false); flash("Brand saved"); }} />
      )}
      {pendingRun && <ConfirmRunDialog pending={pendingRun} onClose={() => setPendingRun(null)} />}
      <Toast message={toast} />
    </div>
  );
}
