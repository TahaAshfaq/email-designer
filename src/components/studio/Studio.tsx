"use client";

import { applyStyle } from "@/lib/email/styles";
import {
  Check, Layers, Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  duplicateSection, sectionName, removeByPath, insertSection, moveSection, moveSectionTo, removeSection, setByPath, updateSection,
} from "@/lib/editor/ops";
import { injectPreview } from "@/lib/editor/previewScript";
import { DEFAULT_BRAND, newSection, normalizeBrand, normalizeDoc, normalizeSection, uid } from "@/lib/email/defaults";
import { Brand, EmailDoc, Section, SectionType, Theme } from "@/lib/email/schema";
import { Template } from "@/lib/email/templates";
import { Toast, cx } from "../ui";
import { BrandDialog } from "./BrandDialog";
import { TopBar } from "./TopBar";
import { ConfirmRunDialog, PendingRun } from "./ConfirmRunDialog";
import { Canvas, Device } from "./Canvas";
import { Composer, ComposerInput, TemplateGallery } from "./Composer";
import { StartChooser, StartKind } from "@/components/onboarding/StartChooser";
import { fetchMe } from "@/lib/onboarding/profile";
import { useRouter } from "next/navigation";
import { SectionInspector, ThemeInspector } from "./Inspector";
import { AiPanel, ChatTurn, Outline } from "./Sidebar";
import type { AttachmentRef } from "@/lib/editor/attachments";
import { signedOutRedirect } from "@/lib/auth/client";
import { LS_BRAND, LS_CLIP, LS_DOC, LS_NAME, LS_PROJECT, LS_UNSAVED, readLocal, readText, write } from "@/lib/account/local";
import {
  MAX_DOC_BYTES, type SaveStatus, type Synced, createProject, createSaver, getProject, putBrand, saveProject, syncAccount,
} from "@/lib/account/client";

async function api<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (signedOutRedirect(res)) throw new Error("Your session ended. Please sign in again.");
  const json = await res.json().catch(() => ({ error: "Unexpected response from the server." }));
  if (!res.ok) throw Object.assign(new Error(json.error ?? `Request failed (${res.status})`), { status: res.status });
  return json as T;
}

/** Sidebars: rounded at the top, running off the bottom edge of the window. */
const SIDE_PANEL = "rounded-t-2xl border border-b-0 border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04),0_10px_30px_-12px_rgba(0,0,0,.14)]";
/** Top of the sidebars: 12px margin + 48px nav bar + 12px gap. */
const PANEL_TOP = 72;
/** Room the canvas leaves around the email for the floating nav bar and sidebars. */
const CANVAS_INSET = { top: PANEL_TOP + 12, left: 12 + 264 + 24, right: 12 + 300 + 24, bottom: 48 };

/** A short project name from the brief: its first few words. */
function nameFromPrompt(prompt: string): string {
  const words = prompt.replace(/\s+/g, " ").trim().split(" ").slice(0, 6).join(" ");
  return words.length < prompt.trim().length ? `${words.replace(/[.,;:!?]+$/, "")}…` : words;
}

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
  if (JSON.stringify(a.theme) !== JSON.stringify(b.theme)) n++;
  return n;
}

/** Empty image slots (shown as "Add image" in the editor) that an AI edit added. */
function imageSpots(d: EmailDoc): string[] {
  return d.sections.flatMap((s) => {
    if (s.type === "image" && !s.url) return [s.id];
    if (s.type === "text" && (s.variant === "image-left" || s.variant === "image-right") && !s.imageUrl) return [s.id];
    if (s.type === "hero" && ["image-top", "image-bottom", "split"].includes(s.variant) && !s.imageUrl) return [s.id];
    return [];
  });
}
function newImageSpots(before: EmailDoc, after: EmailDoc): number {
  const had = new Set(imageSpots(before));
  return imageSpots(after).filter((id) => !had.has(id)).length;
}

export function Studio() {
  const [brand, setBrand] = useState<Brand>(DEFAULT_BRAND);
  const [hist, setHist] = useState<{ past: EmailDoc[]; present: EmailDoc | null; future: EmailDoc[] }>({ past: [], present: null, future: [] });
  const doc = hist.present;
  const [hydrated, setHydrated] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [darkPreview, setDarkPreview] = useState(false);
  /** Set while the preview switches light/dark; cleared once that version is on screen. */
  const [modeSwitch, setModeSwitch] = useState<"light" | "dark" | null>(null);
  const htmlDark = useRef(false);
  useEffect(() => {
    // Safety net: never leave the loader up if a render fails.
    if (!modeSwitch) return;
    const t = setTimeout(() => setModeSwitch(null), 5000);
    return () => clearTimeout(t);
  }, [modeSwitch]);
  const [leftTab, setLeftTab] = useState<"sections" | "ai">("ai");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState<"generate" | "edit" | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [brandOpen, setBrandOpen] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [pendingRun, setPendingRun] = useState<PendingRun | null>(null);
  const [projectName, setProjectName] = useState("");
  const [start, setStart] = useState<StartKind | "choose">("choose");
  const router = useRouter();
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

  // ---------- account (FR-002) ----------
  /** True once the account is loaded from the database; false in preview mode or when it's unavailable. */
  const [remote, setRemote] = useState(false);
  /** The open email's project id; null until a new email is first saved to the account. */
  const [projectId, setProjectId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [tooBig, setTooBig] = useState(false);
  /** The daily AI cap message, shown in the composer (429 from generate). */
  const [capNotice, setCapNotice] = useState<string | null>(null);
  /** What the database last confirmed, to skip saves that change nothing. */
  const lastSaved = useRef("");
  const lastBrand = useRef("");
  const creating = useRef(false);
  const atLimit = useRef(false);
  const latest = useRef({ doc, projectName });
  useEffect(() => { latest.current = { doc, projectName }; }, [doc, projectName]);

  const [projectSaver] = useState(() => {
    const s = createSaver<{ id: string; name: string; doc: EmailDoc; key: string }>({
      save: async (v, { keepalive }) => {
        const ok = await saveProject(v.id, v.name, v.doc, keepalive);
        if (ok) {
          lastSaved.current = v.key;
          if (!s.hasPending && readText(LS_UNSAVED) === v.id) write(LS_UNSAVED, null);
        }
        return ok;
      },
      onStatus: setSaveStatus,
    });
    return s;
  });
  const [brandSaver] = useState(() => createSaver<{ brand: Brand; key: string }>({
    save: async (v, { keepalive }) => {
      const ok = await putBrand(v.brand, keepalive);
      if (ok) lastBrand.current = v.key;
      return ok;
    },
  }));

  // ---------- persistence ----------
  /** Load once: React runs mount effects twice in development, and the account sync must not race itself. */
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const params = new URLSearchParams(location.search);
    const q = params.get("start");
    const wanted = params.get("project");
    const startKind = q === "paste" || q === "prompt" || q === "templates" ? q : null;
    // ?start=new (the projects page's "New email") opens the chooser for a new email.
    const startNew = !!startKind || q === "new";
    // Before this page touches the cache: what could be copied into an empty account.
    const localSnapshot = readLocal();
    let parsedBrand = DEFAULT_BRAND;
    try {
      const b = localStorage.getItem(LS_BRAND);
      parsedBrand = b ? normalizeBrand(JSON.parse(b)) : DEFAULT_BRAND;
      setBrand(parsedBrand);
      setProjectName(localStorage.getItem(LS_NAME) ?? "");
      // ?start=paste|prompt|templates (from onboarding) begins a new email that way.
      if (startNew) {
        if (startKind) setStart(startKind);
        history.replaceState(null, "", "/app");
      } else if (!wanted || readText(LS_PROJECT) === wanted) {
        // The cached email shows at once; the account's copy replaces it below if they differ.
        const d = localStorage.getItem(LS_DOC);
        if (d) setHist({ past: [], present: normalizeDoc(JSON.parse(d), parsedBrand), future: [] });
      }
    } catch {}
    setHydrated(true);
    // Signed in and onboarded? Otherwise send them through sign-up / onboarding first.
    fetchMe().then(async (me) => {
      if (!me.user) { router.replace("/signup"); return; }
      const synced = await syncAccount(me.user.sub, { preview: me.user.preview, local: localSnapshot });
      if (!synced.onboarded) { router.replace("/onboarding"); return; }
      if (!synced.account.available) return; // preview mode or no database: this browser only, as before
      const accountBrand = synced.account.brand ?? parsedBrand;
      if (synced.account.brand) setBrand(synced.account.brand);
      lastBrand.current = synced.account.brand ? JSON.stringify(synced.account.brand) : "";
      if (synced.imported) flash("We brought over your brand and email from this browser");
      await openInitial(synced, accountBrand, startNew ? "new" : wanted);
      setRemote(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Plain /app opens the latest project (O-7); ?project=<id> that one; ?start=… a new email. */
  const openInitial = async (synced: Synced, b: Brand, wanted: string | "new" | null) => {
    if (!synced.account.available) return;
    if (wanted === "new") { setProjectId(null); return; }
    const localId = readText(LS_PROJECT);
    const hasLocalDoc = !!readText(LS_DOC);
    const id = wanted
      ?? (synced.imported ? synced.importedProjectId : null)
      // An email in this browser that was never saved to the account: keep it; it becomes a project.
      ?? (hasLocalDoc && !localId ? null : synced.account.latestProjectId);
    if (!id) {
      if (!(hasLocalDoc && !localId)) replaceDoc(null);
      setProjectId(null);
      return;
    }
    // This browser has changes for that project the database never confirmed: they're newer.
    if (hasLocalDoc && localId === id && readText(LS_UNSAVED) === id) { setProjectId(id); return; }
    const p = await getProject(id);
    if (p === "error") {
      if (localId === id && hasLocalDoc) setProjectId(id);
      else { setError("Couldn't open that email. Please try again."); replaceDoc(null); setProjectId(null); }
      return;
    }
    if (!p) {
      if (wanted) setError("That email wasn't found. It may have been deleted.");
      replaceDoc(null);
      setProjectId(null);
      return;
    }
    const d = normalizeDoc(p.doc, b);
    lastSaved.current = JSON.stringify([p.id, p.name, d]);
    setHist({ past: [], present: d, future: [] });
    setProjectName(p.name);
    setProjectId(p.id);
  };

  useEffect(() => { if (hydrated) localStorage.setItem(LS_BRAND, JSON.stringify(brand)); }, [brand, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem(LS_NAME, projectName); }, [projectName, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    if (doc) localStorage.setItem(LS_DOC, JSON.stringify(doc));
    else localStorage.removeItem(LS_DOC);
  }, [doc, hydrated]);

  // The open project's id lives in the URL and the local cache.
  useEffect(() => {
    if (!remote) return;
    write(LS_PROJECT, projectId);
    const url = projectId ? `/app?project=${projectId}` : "/app";
    if (location.pathname + location.search !== url) history.replaceState(null, "", url);
  }, [projectId, remote]);

  // A new email becomes a project the first time it has a doc; after that, changes autosave.
  useEffect(() => {
    if (!remote || !doc) return;
    const body = JSON.stringify([projectId, projectName, doc]);
    const big = new Blob([body]).size > MAX_DOC_BYTES;
    setTooBig(big);
    if (big) return;
    if (!projectId) {
      if (creating.current || atLimit.current) return;
      creating.current = true;
      createProject(projectName, doc).then((r) => {
        creating.current = false;
        if (r.ok) {
          lastSaved.current = JSON.stringify([r.project.id, projectName, doc]);
          setProjectId(r.project.id);
        } else if (r.limit) {
          atLimit.current = true;
          setError(r.error ?? "You've reached 100 projects. Delete one to make room.");
        }
      });
      return;
    }
    if (body === lastSaved.current) return;
    write(LS_UNSAVED, projectId);
    projectSaver.schedule({ id: projectId, name: projectName, doc, key: body });
  }, [doc, projectName, projectId, remote, projectSaver]);

  useEffect(() => {
    if (!remote) return;
    const key = JSON.stringify(brand);
    if (key !== lastBrand.current) brandSaver.schedule({ brand, key });
  }, [brand, remote, brandSaver]);

  // Leaving the page: send what's left, with keepalive so the request outlives the page.
  useEffect(() => {
    const flush = () => { void projectSaver.flush(true); void brandSaver.flush(true); };
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, [projectSaver, brandSaver]);

  const saveHint = tooBig ? "Too large to save to your account" : saveStatus === "failing" ? "Not saved yet" : null;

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
  const labels = useMemo(() => Object.fromEntries((doc?.sections ?? []).map((s) => [s.id, sectionName(doc!, s.id)!])), [doc]);
  const reqId = useRef(0);
  useEffect(() => {
    if (!doc) { setHtml(null); return; }
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const dark = darkPreview && brand.darkEnabled;
        const r = await api<{ html: string }>("/api/render", { doc, brand, editable: true, dark });
        if (id === reqId.current) { htmlDark.current = dark; setHtml(injectPreview(r.html, labels, selectedId)); }
      } catch (e) {
        if (id === reqId.current) setError((e as Error).message);
      }
    }, 90);
    return () => clearTimeout(t);
    // selectedId deliberately excluded: selection is synced by postMessage, not a re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, brand, labels, renderTick, darkPreview]);

  // ---------- keyboard ----------
  // Copy / cut / paste whole sections.
  const copySection = useCallback((cut: boolean): boolean => {
    const s = doc?.sections.find((x) => x.id === selectedId);
    if (!doc || !s) return false;
    const name = sectionName(doc, s.id);
    const modKey = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
    try { localStorage.setItem(LS_CLIP, JSON.stringify(s)); } catch { return false; }
    if (cut) { commit((d) => removeSection(d, s.id)); setSelectedId(null); }
    flash(cut ? `${name} cut — paste with ${modKey}+V` : `${name} copied — paste with ${modKey}+V`);
    return true;
     
  }, [doc, selectedId, commit]);
  const pasteSection = useCallback((): boolean => {
    let raw: unknown = null;
    try { raw = JSON.parse(localStorage.getItem(LS_CLIP) ?? "null"); } catch {}
    const s = raw ? normalizeSection(raw, brand) : null;
    if (!doc || !s) return false;
    const copy = { ...s, id: uid() };
    commit((d) => insertSection(d, copy, selectedId));
    setSelectedId(copy.id);
    flash("Section pasted");
    return true;
     
  }, [doc, brand, selectedId, commit]);

  // Shared by the editor window and the preview (which forwards keys pressed while it has focus).
  const shortcut = useCallback((key: string, mod: boolean, shift: boolean): boolean => {
    const k = key.toLowerCase();
    if (mod && (k === "c" || k === "x") && !shift) return copySection(k === "x");
    if (mod && k === "v" && !shift) return pasteSection();
    if (mod && k === "z") { if (shift) redo(); else undo(); return true; }
    if (mod && k === "y") { redo(); return true; }
    if (key === "Escape") { setSelectedId(null); return true; }
    if ((key === "Backspace" || key === "Delete") && selectedId) { commit((d) => removeSection(d, selectedId)); setSelectedId(null); return true; }
    return false;
  }, [undo, redo, selectedId, commit, copySection, pasteSection]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement).isContentEditable) return;
      // Ctrl+C with text highlighted on the page copies that text, not the section.
      if ((e.metaKey || e.ctrlKey) && /^[cx]$/i.test(e.key) && window.getSelection()?.toString()) return;
      if (shortcut(e.key, e.metaKey || e.ctrlKey, e.shiftKey)) e.preventDefault();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [shortcut]);

  // ---------- AI ----------
  // Every Claude API call goes through here: the user confirms, and it runs exactly once.
  const confirmRun = (p: PendingRun) => setPendingRun(p);

  const generate = (input: ComposerInput) =>
    confirmRun({ action: "Design a new email", detail: input.prompt, model: aiInfo?.label ?? null, estimate: aiInfo?.estimate.generate ?? "varies by model", run: () => runGenerate(input) });

  const runGenerate = async (input: ComposerInput) => {
    setBusy("generate");
    setError(null);
    setCapNotice(null);
    try {
      const r = await api<{ doc: EmailDoc }>("/api/generate", { mode: "generate", brand, input });
      replaceDoc(r.doc);
      setProjectName(nameFromPrompt(input.prompt));
      setSelectedId(null);
      setTurns([{ role: "user", text: input.prompt }, { role: "ai", text: `Designed your email with ${r.doc.sections.length} sections. Click anything to edit it, or tell me what to change.` }]);
    } catch (e) {
      // Daily AI cap reached: say so in the composer rather than as an error.
      if ((e as { status?: number }).status === 429) setCapNotice((e as Error).message);
      else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const aiEdit = (instruction: string, attachments: AttachmentRef[] = []) => {
    if (!doc) return;
    const scope = selectedId ? doc.sections.find((s) => s.id === selectedId) : null;
    confirmRun({
      action: scope ? `Change the ${sectionName(doc, scope.id)!.toLowerCase()} with AI` : "Change the email with AI",
      detail: attachments.length ? `${instruction} (with ${attachments.length} attachment${attachments.length === 1 ? "" : "s"})` : instruction,
      model: aiInfo?.label ?? null,
      estimate: aiInfo?.estimate.edit ?? "varies by model",
      run: () => runAiEdit(instruction, attachments),
    });
  };

  const runAiEdit = async (instruction: string, attachments: AttachmentRef[] = []) => {
    if (!doc) return;
    setBusy("edit");
    setLeftTab("ai");
    const scope = selectedId ? doc.sections.find((s) => s.id === selectedId) : null;
    setTurns((t) => [...t, {
      role: "user",
      text: scope ? `${instruction} (${sectionName(doc, scope.id)})` : instruction,
      media: attachments.map((a) => ({ url: a.url, kind: a.kind, name: a.name })),
    }]);
    try {
      const r = await api<{ doc: EmailDoc }>("/api/generate", { mode: "edit", brand, doc, instruction, selectedId, attachments });
      const n = countChanged(doc, r.doc);
      commit(r.doc);
      // If the AI replaced the selected section, select what took its place.
      if (selectedId && !r.doc.sections.some((s) => s.id === selectedId)) {
        const oldIds = new Set(doc.sections.map((s) => s.id));
        setSelectedId(r.doc.sections.find((s) => !oldIds.has(s.id))?.id ?? null);
      }
      const spots = newImageSpots(doc, r.doc);
      const spotNote = spots ? ` I left ${spots === 1 ? "a spot" : `${spots} spots`} for ${spots === 1 ? "an image" : "images"}: click “Add image” in the email to add yours.` : "";
      setTurns((t) => [...t, { role: "ai", text: n ? `Done — updated ${n} ${n === 1 ? "part" : "parts"} of the email.${spotNote} Undo with ⌘Z if you don’t like it.` : "I didn’t find anything to change for that. Try being more specific?" }]);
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
    a.download = `${(projectName || "email").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).toLowerCase() || "email"}.html`;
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
    setProjectName(t.name);
    replaceDoc(t.build(brand));
    setSelectedId(null);
    setTurns([]);
  };

  if (!hydrated) return <div className="h-full" />;

  const editorVisible = !!doc || busy === "generate";

  return (
    <div className={cx("relative flex h-full flex-col", editorVisible ? "canvas-dots" : "bg-[#fafafa]")}>
      {/* top bar (the editor only; the start screens have none) */}
      {editorVisible && <TopBar
        className={editorVisible ? "absolute left-3 right-3 top-3" : "relative mx-3 mt-3"}
        hasDoc={!!doc}
        device={device}
        onDevice={setDevice}
        darkAvailable={brand.darkEnabled}
        dark={darkPreview && brand.darkEnabled}
        onDark={(v) => {
          if (v === (darkPreview && brand.darkEnabled)) return;
          setModeSwitch(v ? "dark" : "light");
          setDarkPreview(v);
        }}
        projectName={projectName}
        onRename={setProjectName}
        onNew={() => {
          if (doc && !confirm(remote ? "Start a new email? This one stays in your projects." : "Start a new email? The current one will be cleared.")) return;
          void projectSaver.flush();
          replaceDoc(null); setTurns([]); setSelectedId(null); setError(null); setProjectName(""); setStart("choose");
          setProjectId(null); lastSaved.current = ""; atLimit.current = false;
        }}
        saveHint={saveHint}
        onBranding={() => setBrandOpen(true)}
        onCopyGmail={async () => { try { await copyForGmail(); return true; } catch { flash("Couldn’t access the clipboard"); return false; } }}
        onCopyHtml={() => { copyHtml().catch(() => flash("Couldn’t access the clipboard")); }}
        onDownload={() => { download(); }}
      />}

      {error && (
        <div className={cx("z-40 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2 text-[13px] text-red-700 shadow-sm", editorVisible ? "absolute left-1/2 top-[72px] max-w-[560px] -translate-x-1/2" : "mx-3 mt-3")}>
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-medium underline">Dismiss</button>
        </div>
      )}

      {!editorVisible ? (
        <main className="relative flex-1 overflow-hidden">
          {start === "templates" ? (
            <TemplateGallery brand={brand} onTemplate={onTemplate} onBack={() => setStart("choose")} />
          ) : start === "paste" || start === "prompt" ? (
            <Composer key={start} brand={brand} busy={!!busy} mode={start} notice={capNotice} onGenerate={generate} onBack={() => { setCapNotice(null); setStart("choose"); }} />
          ) : (
            <div className="scrollbar-thin h-full overflow-y-auto bg-[linear-gradient(180deg,#FFF4FE_0%,#FFFFFF_60%,#F1FDFF_100%)]">
              <div className="mx-auto max-w-[1040px] px-6 pb-20 pt-16">
                <div className="ob-step text-center">
                  <h1 className="font-fun text-[40px] font-semibold leading-tight text-ink">How do you want to start?</h1>
                  <p className="mt-2 text-[16px] text-ink/60">Every email comes out in your brand, ready to edit.</p>
                  <a href="/projects" className="mt-3 inline-block font-fun text-[15px] font-semibold text-candy-700 hover:underline">Your emails →</a>
                </div>
                <div className="mt-10"><StartChooser onPick={setStart} /></div>
              </div>
            </div>
          )}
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
                <AiPanel turns={turns} busy={busy === "edit"} onSend={aiEdit} selectedLabel={selected ? sectionName(doc, selected.id) : null} onClearSelection={() => setSelectedId(null)} brandColor={doc.theme.primaryColor ?? brand.primaryColor} />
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
                switching={modeSwitch}
                onKey={({ key, mod, shift }) => shortcut(key, mod, shift)}
                onShown={() => {
                  // Only clear once the version for the chosen mode is the one on screen.
                  if (modeSwitch && htmlDark.current === (modeSwitch === "dark")) setTimeout(() => setModeSwitch(null), 220);
                }}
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
                dark={darkPreview && brand.darkEnabled}
                onPatch={(patch) => commit((d) => updateSection(d, selected.id, patch as Partial<Section>))}
                onMove={(dir) => commit((d) => moveSection(d, selected.id, dir))}
                onDuplicate={() => { const r = duplicateSection(doc, selected.id); commit(r.doc); setSelectedId(r.newId); }}
                onDelete={() => { commit((d) => removeSection(d, selected.id)); setSelectedId(null); }}
              />
            ) : doc ? (
              <ThemeInspector
                doc={doc}
                brand={brand}
                dark={darkPreview && brand.darkEnabled}
                onBranding={() => setBrandOpen(true)}
                onTheme={(p: Partial<Theme>) => commit((d) => ({ ...d, theme: { ...d.theme, ...p } }))}
                onStyle={(k) => commit((d) => applyStyle(d, k))}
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
