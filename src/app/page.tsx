/* eslint-disable @next/next/no-img-element -- small static SVGs from /public */
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, Check, Copy, FileText, Layers, Moon, MousePointerClick, Palette, Paperclip, Smartphone, Sparkles, Wand2,
} from "lucide-react";
import { EmailFrame } from "@/components/landing/EmailFrame";
import { StyleGallery } from "@/components/landing/StyleGallery";
import { TypedPrompt } from "@/components/landing/TypedPrompt";
import { DEMO_BRANDS, showcaseUrl } from "@/lib/landing/showcase";

export const metadata: Metadata = {
  title: "Emolu — Beautiful emails, designed from one sentence",
  description: "Describe the email you need. Emolu designs it in your brand, lets you edit everything, and copies straight into Gmail.",
};

const APP = "/app";

function Logo({ className = "h-[34px]" }: { className?: string }) {
  return <img src="/brand/emolu-logo.svg" alt="Emolu" width={83} height={34} className={`${className} w-auto`} />;
}

function CTA({ children = "Start designing — free", size = "lg" }: { children?: React.ReactNode; size?: "lg" | "md" }) {
  return (
    <Link href={APP}
      className={`group inline-flex items-center gap-2 rounded-full bg-zinc-900 font-medium text-white shadow-[0_8px_24px_-8px_rgba(24,24,27,.5)] transition hover:bg-zinc-800 ${size === "lg" ? "h-12 px-6 text-[15px]" : "h-10 px-5 text-[14px]"}`}>
      {children}
      <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: React.ReactNode; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="mb-3 text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-600">{eyebrow}</div>
      <h2 className="font-display text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-zinc-900 sm:text-[42px]">{title}</h2>
      {sub && <p className="mt-4 text-[17px] leading-relaxed text-zinc-600">{sub}</p>}
    </div>
  );
}

const STEPS = [
  { icon: Sparkles, title: "Describe it", body: "Say what the email is for, in a sentence. Attach a brief, a PDF or photos if you have them." },
  { icon: MousePointerClick, title: "Make it yours", body: "Click any text to edit it. Swap layouts, colors and backgrounds, or ask AI to change one section." },
  { icon: Copy, title: "Send it", body: "Copy it into Gmail in one click, or export clean HTML for any email tool." },
];

const FEATURES = [
  { icon: MousePointerClick, title: "Edit right in the email", body: "Click to change words, select text to bold it or add a link, and click images and buttons to change them." },
  { icon: Wand2, title: "AI that edits, not just writes", body: "Select a section and ask for a change. Only that part is redesigned; the rest stays as you left it." },
  { icon: Paperclip, title: "Bring your own material", body: "Attach photos, videos, PDFs or notes. Emolu reads them and builds the email from your real details." },
  { icon: Palette, title: "Always on brand", body: "Set your logo, colors and fonts once. Every email and every style follows them." },
  { icon: Moon, title: "Dark mode, designed", body: "Give your brand a dark palette and preview every email the way dark-mode readers will see it." },
  { icon: Smartphone, title: "Built for every inbox", body: "Real email HTML that holds up in Gmail, Outlook and Apple Mail, and stacks neatly on phones." },
];

const FAQ = [
  { q: "Is Emolu free?", a: "Yes, Emolu is free while it's in beta. There's no signup: open the editor and start designing." },
  { q: "Will my email look right in Gmail and Outlook?", a: "Emolu writes email-safe HTML (the table-based kind email apps expect) with styles inlined, and checks text contrast for you. Use “Copy for Gmail” to paste it into a Gmail draft, or export the HTML." },
  { q: "Do I need to know design or code?", a: "No. Describe what you want and pick a style. Everything else is click-to-edit." },
  { q: "Can I use my own brand?", a: "Yes. Add your logo, colors, fonts and tone of voice in Branding, including an optional dark mode palette. Every email follows them." },
  { q: "Which AI does Emolu use?", a: "Claude, by Anthropic. Emolu asks before every AI run, so nothing is generated without you." },
  { q: "Where are my emails stored?", a: "In your browser, on your device. Images and files you attach are uploaded so email apps can show them." },
];

export default function Landing() {
  return (
    <div className="min-h-full bg-[#FBFBFD] text-zinc-900">
      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/60 bg-white/75 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="Emolu home"><Logo /></Link>
          <div className="hidden items-center gap-8 text-[14px] text-zinc-600 md:flex">
            <a href="#how" className="transition hover:text-zinc-900">How it works</a>
            <a href="#styles" className="transition hover:text-zinc-900">Styles</a>
            <a href="#features" className="transition hover:text-zinc-900">Features</a>
            <a href="#faq" className="transition hover:text-zinc-900">FAQ</a>
          </div>
          <CTA size="md">Open editor</CTA>
        </nav>
      </header>

      <main>
        {/* hero */}
        <section className="landing-glow relative overflow-hidden">
          <div className="canvas-dots pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" aria-hidden />
          <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-16 text-center sm:pt-24">
            <div className="rise mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-zinc-700 shadow-sm ring-1 ring-zinc-200">
              <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-500" /> AI email designer · Free in beta
            </div>
            <h1 className="rise mx-auto max-w-4xl font-display text-[44px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[68px]">
              Beautiful emails, <span className="text-gradient">designed from one sentence.</span>
            </h1>
            <p className="rise mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-zinc-600 sm:text-[19px]">
              Describe the email you need. Emolu designs it in your brand, lets you edit every word, layout and color, and copies it straight into Gmail.
            </p>
            <div className="rise mt-9 flex flex-wrap items-center justify-center gap-3">
              <CTA />
              <a href="#styles" className="inline-flex h-12 items-center rounded-full px-6 text-[15px] font-medium text-zinc-700 ring-1 ring-zinc-300 transition hover:bg-white hover:ring-zinc-400">See the styles</a>
            </div>
            <p className="mt-5 text-[13px] text-zinc-500">No signup · Works in Gmail, Outlook and Apple Mail</p>
          </div>

          {/* product visual: the editor, with a real email */}
          <div className="relative mx-auto max-w-6xl px-5 pb-24">
            <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_4px_rgba(0,0,0,.04),0_40px_80px_-30px_rgba(30,27,75,.45)] ring-1 ring-zinc-900/10">
              <div className="flex h-11 items-center gap-1.5 border-b border-zinc-100 bg-zinc-50/80 px-4">
                <span className="h-3 w-3 rounded-full bg-[#FF5F57]" /><span className="h-3 w-3 rounded-full bg-[#FEBC2E]" /><span className="h-3 w-3 rounded-full bg-[#28C840]" />
                <div className="mx-auto flex h-7 w-full max-w-sm items-center justify-center rounded-md bg-white text-[12px] text-zinc-400 ring-1 ring-zinc-200">emolu · Product launch</div>
              </div>
              <div className="canvas-dots grid gap-4 p-4 md:grid-cols-[250px_1fr] lg:grid-cols-[250px_1fr_210px]">
                {/* AI panel */}
                <div className="hidden flex-col rounded-xl bg-white p-3 text-left shadow-sm ring-1 ring-zinc-200 md:flex">
                  <div className="mb-3 flex items-center gap-1.5 text-[12.5px] font-semibold text-zinc-800"><Sparkles size={13} className="text-brand-500" /> Design with AI</div>
                  <div className="ml-auto max-w-[92%] rounded-2xl rounded-br-md bg-zinc-900 px-3 py-2 text-[12.5px] leading-relaxed text-white">
                    <TypedPrompt text="Announce our Workflows launch to existing customers. Upbeat, with a link to the demo." />
                  </div>
                  <div className="mt-3 max-w-[92%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[12.5px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
                    Done: 7 sections, in your brand. Click anything to change it.
                  </div>
                  <div className="mt-auto rounded-xl p-2 text-[12px] text-zinc-400 ring-1 ring-zinc-200">
                    <span className="mb-1.5 inline-block rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700 ring-1 ring-brand-200">Hero section</span>
                    <div>Make the headline punchier…</div>
                  </div>
                </div>
                {/* email */}
                <div className="mx-auto w-full max-w-[600px] overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgba(0,0,0,.06),0_20px_40px_-20px_rgba(0,0,0,.25)] ring-1 ring-zinc-900/5">
                  <EmailFrame eager src={showcaseUrl("launch", "bold")} title="A product launch email designed by Emolu" maxHeight={560} />
                </div>
                {/* style panel */}
                <div className="hidden rounded-xl bg-white p-3 text-left shadow-sm ring-1 ring-zinc-200 lg:block">
                  <div className="mb-2 text-[12px] font-semibold text-zinc-700">Style</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {["Minimal", "Bold", "Editorial", "Playful", "Classic", "Elegant"].map((n) => (
                      <div key={n} className={`rounded-lg p-1.5 text-[11px] font-medium ${n === "Bold" ? "bg-brand-50 text-brand-700 ring-2 ring-brand-500" : "text-zinc-500 ring-1 ring-zinc-200"}`}>
                        <div className={`mb-1 h-7 rounded ${n === "Bold" ? "bg-brand-500" : n === "Elegant" ? "bg-zinc-900" : n === "Editorial" ? "bg-[#F2EBDF]" : n === "Playful" ? "bg-brand-100" : "bg-zinc-100"}`} />
                        {n}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2 text-[11.5px] text-zinc-500">
                    <div className="flex items-center justify-between">Layout <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">Card</span></div>
                    <div className="flex items-center justify-between">Buttons <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">Pill</span></div>
                  </div>
                </div>
              </div>
            </div>
            {/* floating proof chips, on the frame's top edge where they cover nothing */}
            <div className="float-slow absolute right-12 top-[-16px] hidden items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-medium text-zinc-700 shadow-lg ring-1 ring-zinc-200 lg:flex">
              <img src="/brand/gmail.svg" alt="" width={16} height={12} /> Copied for Gmail <Check size={14} className="text-emerald-600" />
            </div>
            <div className="float-slow absolute left-28 top-[-16px] hidden items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-medium text-zinc-700 shadow-lg ring-1 ring-zinc-200 [animation-delay:1.5s] lg:flex">
              <Moon size={14} className="text-brand-600" /> Dark mode ready
            </div>
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="scroll-mt-20 border-t border-zinc-200/60 bg-white py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHead eyebrow="How it works" title="From idea to inbox in a minute" sub="No templates to wrestle with, no HTML to fix. Just say what you need." />
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <div key={s.title} className="relative rounded-2xl bg-[#FBFBFD] p-7 ring-1 ring-zinc-200/80">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-zinc-200"><s.icon size={20} /></span>
                    <span className="font-display text-[40px] font-semibold leading-none text-zinc-200">0{i + 1}</span>
                  </div>
                  <h3 className="font-display text-[19px] font-semibold text-zinc-900">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-zinc-600">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* styles */}
        <section id="styles" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHead eyebrow="Styles" title={<>Eight looks. <span className="text-gradient">One click.</span></>}
              sub="Each style redesigns the whole email (type, spacing, layouts and decoration) while keeping your brand. Pick one and fine-tune from there." />
            <div className="mt-14"><StyleGallery /></div>
          </div>
        </section>

        {/* brand */}
        <section className="border-y border-zinc-200/60 bg-white py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHead eyebrow="Your brand" title="Set it once. Every email follows."
              sub="Logo, colors, fonts and tone of voice go into Branding. Here's the same invitation for three different brands." />
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {(["northwind", "bloom", "fernway"] as const).map((b) => {
                const br = DEMO_BRANDS[b]!;
                return (
                  <figure key={b}>
                    <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,.05),0_24px_48px_-28px_rgba(0,0,0,.35)] ring-1 ring-zinc-900/5">
                      <EmailFrame src={showcaseUrl("event", "playful", b)} title={`Event invitation for ${br.name}`} maxHeight={520} />
                    </div>
                    <figcaption className="mt-4 flex items-center gap-2.5">
                      <span className="flex -space-x-1">
                        {[br.primaryColor, br.secondaryColor, br.accentColor].map((c) => <span key={c} className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: c }} />)}
                      </span>
                      <span className="text-[14px] font-medium text-zinc-800">{br.name}</span>
                      <span className="text-[13px] text-zinc-400">· demo brand</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </section>

        {/* features */}
        <section id="features" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHead eyebrow="Features" title="Everything an email needs. Nothing it doesn't." />
            <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-zinc-200/70 ring-1 ring-zinc-200/70 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="bg-white p-7">
                  <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-50 to-brand-50 text-brand-600 ring-1 ring-brand-100"><f.icon size={18} /></span>
                  <h3 className="font-display text-[17px] font-semibold text-zinc-900">{f.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-zinc-600">{f.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-3 text-[13.5px] text-zinc-600 sm:grid-cols-3">
              {[
                { icon: Layers, t: "13 section types, 37 layouts" },
                { icon: FileText, t: "Clean HTML export for any email tool" },
                { icon: Copy, t: "One-click copy into Gmail" },
              ].map((x) => (
                <div key={x.t} className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 ring-1 ring-zinc-200/70"><x.icon size={15} className="text-zinc-400" /> {x.t}</div>
              ))}
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="scroll-mt-20 border-t border-zinc-200/60 bg-white py-24">
          <div className="mx-auto max-w-3xl px-5">
            <SectionHead eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-12 divide-y divide-zinc-200 border-y border-zinc-200">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[16.5px] font-medium text-zinc-900 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-500 transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 pr-10 text-[15px] leading-relaxed text-zinc-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* final CTA */}
        <section className="px-5 py-24">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-zinc-950 px-6 py-20 text-center">
            <div className="pointer-events-none absolute inset-0 opacity-80" aria-hidden
              style={{ background: "radial-gradient(45% 70% at 15% 0%, rgba(245,85,234,.35), transparent 70%), radial-gradient(45% 70% at 90% 100%, rgba(85,125,245,.4), transparent 70%)" }} />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-white sm:text-[48px]">Design your next email in a minute.</h2>
              <p className="mx-auto mt-4 max-w-lg text-[17px] text-zinc-300">Free while in beta. No signup, no credit card.</p>
              <Link href={APP} className="group mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-medium text-zinc-900 transition hover:bg-zinc-100">
                Start designing — free <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200/60 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-[13px] text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-3"><Logo className="h-[28px]" /> <span>AI email designer</span></div>
          <div className="flex items-center gap-6">
            <a href="#how" className="hover:text-zinc-800">How it works</a>
            <a href="#styles" className="hover:text-zinc-800">Styles</a>
            <a href="#faq" className="hover:text-zinc-800">FAQ</a>
            <Link href={APP} className="font-medium text-zinc-800 hover:text-zinc-950">Open editor</Link>
          </div>
          <div>© 2026 Emolu</div>
        </div>
      </footer>
    </div>
  );
}
