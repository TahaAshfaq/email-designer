"use client";

import { ArrowLeft, ArrowRight, ChevronDown, Lock, LockOpen, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Brand } from "@/lib/email/schema";
import { TEMPLATES, Template } from "@/lib/email/templates";
import { cx, inputCls } from "../ui";

export interface ComposerInput {
  prompt: string;
  emailType: string | null;
  audience: string | null;
  tone: string | null;
  content: string | null;
  /** Pasted email whose words must stay exactly as written. */
  lockText?: boolean;
}

const TYPES = ["Announcement", "Newsletter", "Promotion", "Sales outreach", "Welcome", "Event invite", "Follow-up", "Customer update", "Abandoned cart"];
const TONES = ["Professional", "Friendly", "Bold", "Premium", "Playful", "Urgent"];

const EXAMPLES = [
  { type: "Announcement", text: "Announce our new AI search feature to existing customers. It finds anything across docs, chats and tickets in under a second." },
  { type: "Sales outreach", text: "Cold email to a Head of Marketing at a mid-size e-commerce brand, offering a 20-minute call about cutting email design time." },
  { type: "Promotion", text: "Spring sale: 30% off all annual plans until March 31. Push people to upgrade before the deadline." },
  { type: "Event invite", text: "Invite our community to a free online workshop, 'Design emails people actually read', on April 9 at 5pm CET." },
];

function TemplateCard({ t, brand, onPick, tall = false }: { t: Template; brand: Brand; onPick: () => void; tall?: boolean }) {
  const H = tall ? 320 : 220;
  const [html, setHtml] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 680));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let live = true;
    fetch("/api/render", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ doc: t.build(brand), brand, editable: false }) })
      .then((r) => r.json())
      .then((r) => live && setHtml(r.html))
      .catch(() => {});
    return () => { live = false; };
  }, [t, brand]);
  return (
    <button onClick={onPick} className="group w-full text-left">
      <div ref={box} style={{ height: H }} className="relative overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-zinc-200 transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_16px_40px_-16px_rgba(0,0,0,.3)] group-hover:ring-zinc-300">
        {html ? (
          <iframe title={t.name} srcDoc={html} tabIndex={-1} sandbox="" className="pointer-events-none absolute left-0 top-0 origin-top-left border-0" style={{ width: 680, height: H / scale, transform: `scale(${scale})` }} />
        ) : (
          <div className="skeleton absolute inset-0" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition group-hover:opacity-100" />
        <div className="absolute bottom-2.5 right-2.5 translate-y-1 rounded-lg bg-white px-2.5 py-1 text-[12px] font-semibold text-zinc-800 opacity-0 shadow transition group-hover:translate-y-0 group-hover:opacity-100">Use template</div>
      </div>
      <div className="mt-2.5 px-0.5">
        <div className="text-[13px] font-semibold text-zinc-800">{t.name}</div>
        <div className="text-[12px] text-zinc-400">{t.purpose}</div>
      </div>
    </button>
  );
}

/** "Start with a template": the eight templates, shown in the user's brand. */
export function TemplateGallery({ brand, onTemplate, onBack }: { brand: Brand; onTemplate: (t: Template) => void; onBack: () => void }) {
  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <div className="relative mx-auto max-w-[1080px] px-6 pb-24 pt-12">
        <button onClick={onBack} className="mb-6 flex items-center gap-1.5 font-fun text-[15px] font-semibold text-ink/50 transition hover:text-ink"><ArrowLeft size={16} /> Other ways to start</button>
        <div className="ob-step text-center">
          <h1 className="font-fun text-[40px] font-semibold leading-tight text-ink">Pick a template</h1>
          <p className="mt-2 text-[16px] text-ink/60">Already in your brand. Open one and change anything.</p>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {TEMPLATES.map((t, i) => (
            <div key={t.id} className="ob-pop" style={{ animationDelay: `${80 + i * 60}ms` }}>
              <TemplateCard t={t} brand={brand} onPick={() => onTemplate(t)} tall />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Composer({ brand, busy, mode = "prompt", notice, onGenerate, onBack }: { brand: Brand; busy: boolean; mode?: "prompt" | "paste"; notice?: string | null; onGenerate: (i: ComposerInput) => void; onBack: () => void }) {
  const paste = mode === "paste";
  const [locked, setLocked] = useState(true);
  const [prompt, setPrompt] = useState("");
  const [type, setType] = useState<string | null>(null);
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [more, setMore] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ta.current?.focus();
  }, []);

  const submit = () => {
    if (prompt.trim().length < 3 || busy) return;
    if (paste) {
      onGenerate({ prompt: "Design the email the user pasted below.", emailType: type, audience: null, tone: null, content: prompt.trim(), lockText: locked });
      return;
    }
    onGenerate({ prompt: prompt.trim(), emailType: type, audience: audience.trim() || null, tone, content: content.trim() || null });
  };

  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(99,102,241,.13),transparent)]" />
      <div className="relative mx-auto max-w-[760px] px-6 pb-24 pt-12">
        <button onClick={onBack} className="mb-6 flex items-center gap-1.5 font-fun text-[15px] font-semibold text-ink/50 transition hover:text-ink"><ArrowLeft size={16} /> Other ways to start</button>
        <div className="rise text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-medium text-zinc-600 shadow-sm ring-1 ring-zinc-200">
            <Sparkles size={12} className="text-brand-500" /> On-brand for <span className="font-semibold text-zinc-800">{brand.name}</span>
          </div>
          <h1 className="font-fun text-[42px] font-semibold leading-[1.08] text-ink">What do you want to send?</h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-zinc-500">{paste ? "Paste the email you wrote. Emolu designs it in your brand." : "Describe it in a sentence or two. You’ll get a designed, editable email in your brand."}</p>
        </div>

        <div className="rise mt-9 rounded-2xl bg-white p-2 shadow-[0_1px_2px_rgba(0,0,0,.04),0_24px_60px_-24px_rgba(0,0,0,.25)] ring-1 ring-zinc-200 [animation-delay:60ms]">
          <textarea
            ref={ta}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
            rows={paste ? 10 : 3}
            placeholder={paste ? "Paste your email here" : "e.g. Announce our new mobile app to existing customers. Highlight offline mode and faster sync, and ask them to download it."}
            className="w-full resize-none bg-transparent px-3 pt-2.5 text-[15px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          {paste && (
            <button type="button" onClick={() => setLocked(!locked)} aria-pressed={locked}
              className={cx("mx-2 mb-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 transition", locked ? "bg-candy-50 ring-candy-300" : "bg-zinc-50 ring-zinc-200 hover:ring-zinc-300")}>
              <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-lg", locked ? "bg-candy-500 text-white" : "bg-white text-zinc-500 ring-1 ring-zinc-200")}>{locked ? <Lock size={16} /> : <LockOpen size={16} />}</span>
              <span className="flex-1">
                <span className="block text-[13.5px] font-semibold text-zinc-900">{locked ? "Text locked" : "Text unlocked"}</span>
                <span className="block text-[12.5px] text-zinc-500">{locked ? "Every word stays exactly as you wrote it. Only the design changes." : "Emolu may lightly adjust wording to fit the design (shorter headline, button labels)."}</span>
              </span>
              <span className={cx("relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors", locked ? "bg-candy-500" : "bg-zinc-300")}>
                <span className={cx("absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all", locked ? "left-[19px]" : "left-[3px]")} />
              </span>
            </button>
          )}
          <div className={cx("flex flex-wrap gap-1.5 px-2.5 pb-2 pt-1", paste && "hidden")}>
            {TYPES.map((t) => (
              <button key={t} onClick={() => setType(type === t ? null : t)}
                className={cx("rounded-full px-2.5 py-1 text-[12px] font-medium transition",
                  type === t ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900")}>
                {t}
              </button>
            ))}
          </div>

          {more && !paste && (
            <div className="rise grid gap-3 border-t border-zinc-100 px-2.5 pb-1 pt-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[12px] font-medium text-zinc-600">Audience</span>
                <input className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="e.g. Trial users who haven't upgraded" />
              </label>
              <div>
                <span className="mb-1 block text-[12px] font-medium text-zinc-600">Tone</span>
                <div className="flex flex-wrap gap-1">
                  {TONES.map((t) => (
                    <button key={t} onClick={() => setTone(tone === t ? null : t)}
                      className={cx("rounded-md px-2 py-1 text-[12px] font-medium ring-1 transition",
                        tone === t ? "bg-brand-50 text-brand-700 ring-brand-300" : "text-zinc-600 ring-zinc-200 hover:ring-zinc-300")}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[12px] font-medium text-zinc-600">Key details <span className="font-normal text-zinc-400">— facts, links, prices, dates, names to include</span></span>
                <textarea className={cx(inputCls, "resize-y")} rows={4} value={content} onChange={(e) => setContent(e.target.value)}
                  placeholder={"Paste rough notes. e.g.\n- Offline mode: works on planes\n- Sync is 3× faster\n- Download: https://example.com/app"} />
              </label>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-1.5 pt-2">
            <button onClick={() => setMore(!more)} className={cx("flex items-center gap-1 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800", paste && "invisible")}>
              <ChevronDown size={14} className={cx("transition", more && "rotate-180")} /> {more ? "Fewer options" : "Audience, tone & details"}
            </button>
            <button onClick={submit} disabled={prompt.trim().length < 3 || busy}
              className="group flex h-9 items-center gap-1.5 rounded-xl bg-zinc-900 pl-3.5 pr-3 text-[13.5px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,.15)_inset,0_4px_12px_-4px_rgba(0,0,0,.4)] transition hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none">
              <Sparkles size={14} /> Design email
              <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {notice && (
          <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-center text-[14px] font-medium text-amber-800 ring-1 ring-amber-200">{notice}</p>
        )}

        <div className={cx("rise mt-4 flex flex-wrap justify-center gap-2 [animation-delay:120ms]", paste && "hidden")}>
          {EXAMPLES.map((ex) => (
            <button key={ex.text} onClick={() => { setPrompt(ex.text); setType(ex.type); ta.current?.focus(); }}
              className="max-w-[340px] truncate rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-zinc-500 ring-1 ring-zinc-200 transition hover:bg-white hover:text-zinc-800 hover:shadow-sm">
              <span className="font-medium text-zinc-700">{ex.type}:</span> {ex.text}
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}
