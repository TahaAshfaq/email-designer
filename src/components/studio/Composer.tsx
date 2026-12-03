"use client";

import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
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
}

const TYPES = ["Announcement", "Newsletter", "Promotion", "Sales outreach", "Welcome", "Event invite", "Follow-up", "Customer update", "Abandoned cart"];
const TONES = ["Professional", "Friendly", "Bold", "Premium", "Playful", "Urgent"];

const EXAMPLES = [
  { type: "Announcement", text: "Announce our new AI search feature to existing customers. It finds anything across docs, chats and tickets in under a second." },
  { type: "Sales outreach", text: "Cold email to a Head of Marketing at a mid-size e-commerce brand, offering a 20-minute call about cutting email design time." },
  { type: "Promotion", text: "Spring sale: 30% off all annual plans until March 31. Push people to upgrade before the deadline." },
  { type: "Event invite", text: "Invite our community to a free online workshop, 'Design emails people actually read', on April 9 at 5pm CET." },
];

function TemplateCard({ t, brand, onPick }: { t: Template; brand: Brand; onPick: () => void }) {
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
    <button onClick={onPick} className="group text-left">
      <div ref={box} className="relative h-[220px] overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-zinc-200 transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_16px_40px_-16px_rgba(0,0,0,.3)] group-hover:ring-zinc-300">
        {html ? (
          <iframe title={t.name} srcDoc={html} tabIndex={-1} sandbox="" className="pointer-events-none absolute left-0 top-0 origin-top-left border-0" style={{ width: 680, height: 220 / scale, transform: `scale(${scale})` }} />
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

export function Composer({ brand, busy, onGenerate, onTemplate }: { brand: Brand; busy: boolean; onGenerate: (i: ComposerInput) => void; onTemplate: (t: Template) => void }) {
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
    onGenerate({ prompt: prompt.trim(), emailType: type, audience: audience.trim() || null, tone, content: content.trim() || null });
  };

  return (
    <div className="scrollbar-thin h-full overflow-y-auto">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(99,102,241,.13),transparent)]" />
      <div className="relative mx-auto max-w-[760px] px-6 pb-24 pt-16">
        <div className="rise text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-medium text-zinc-600 shadow-sm ring-1 ring-zinc-200">
            <Sparkles size={12} className="text-brand-500" /> On-brand for <span className="font-semibold text-zinc-800">{brand.name}</span>
          </div>
          <h1 className="text-[40px] font-semibold leading-[1.08] tracking-[-0.035em] text-zinc-900">What do you want to send?</h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-zinc-500">Describe it in a sentence or two. You’ll get a designed, editable email in your brand.</p>
        </div>

        <div className="rise mt-9 rounded-2xl bg-white p-2 shadow-[0_1px_2px_rgba(0,0,0,.04),0_24px_60px_-24px_rgba(0,0,0,.25)] ring-1 ring-zinc-200 [animation-delay:60ms]">
          <textarea
            ref={ta}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
            rows={3}
            placeholder="e.g. Announce our new mobile app to existing customers. Highlight offline mode and faster sync, and ask them to download it."
            className="w-full resize-none bg-transparent px-3 pt-2.5 text-[15px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          <div className="flex flex-wrap gap-1.5 px-2.5 pb-2 pt-1">
            {TYPES.map((t) => (
              <button key={t} onClick={() => setType(type === t ? null : t)}
                className={cx("rounded-full px-2.5 py-1 text-[12px] font-medium transition",
                  type === t ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900")}>
                {t}
              </button>
            ))}
          </div>

          {more && (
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
            <button onClick={() => setMore(!more)} className="flex items-center gap-1 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800">
              <ChevronDown size={14} className={cx("transition", more && "rotate-180")} /> {more ? "Fewer options" : "Audience, tone & details"}
            </button>
            <button onClick={submit} disabled={prompt.trim().length < 3 || busy}
              className="group flex h-9 items-center gap-1.5 rounded-xl bg-zinc-900 pl-3.5 pr-3 text-[13.5px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,.15)_inset,0_4px_12px_-4px_rgba(0,0,0,.4)] transition hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none">
              <Sparkles size={14} /> Design email
              <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        <div className="rise mt-4 flex flex-wrap justify-center gap-2 [animation-delay:120ms]">
          {EXAMPLES.map((ex) => (
            <button key={ex.text} onClick={() => { setPrompt(ex.text); setType(ex.type); ta.current?.focus(); }}
              className="max-w-[340px] truncate rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-zinc-500 ring-1 ring-zinc-200 transition hover:bg-white hover:text-zinc-800 hover:shadow-sm">
              <span className="font-medium text-zinc-700">{ex.type}:</span> {ex.text}
            </button>
          ))}
        </div>

        <div className="rise mt-16 [animation-delay:180ms]">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-zinc-900">Or start from a template</h2>
            <span className="text-[12px] text-zinc-400">Shown in your brand</span>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {TEMPLATES.map((t) => <TemplateCard key={t.id} t={t} brand={brand} onPick={() => onTemplate(t)} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
