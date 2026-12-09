/* eslint-disable @next/next/no-img-element -- static WebP thumbnails and SVGs from /public */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, FileText, Paperclip, Plus } from "lucide-react";
import { BeforeAfter } from "@/components/landing/BeforeAfter";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { Plane } from "@/components/landing/Plane";
import { Reveal } from "@/components/landing/Reveal";
import { thumb } from "@/lib/landing/showcase";

export const metadata: Metadata = {
  title: "Emolu — Emails shouldn't be boring",
  description: "Emolu turns plain words into beautifully designed, on-brand emails you can edit in place and paste straight into Gmail.",
};

const APP = "/app";

// ---------- small pieces ----------

function Logo({ className = "h-[36px]" }: { className?: string }) {
  return <img src="/brand/emolu-logo.svg" alt="Emolu" width={88} height={36} className={`${className} w-auto`} />;
}

function Sticker({ children, className = "", r = 0, tone = "white" }: { children: React.ReactNode; className?: string; r?: number; tone?: "white" | "pink" | "blue" | "ink" }) {
  const tones = {
    white: "bg-white text-ink border-[#EFE3F3]",
    pink: "bg-candy-100 text-candy-700 border-candy-300",
    blue: "bg-ocean-100 text-ocean-700 border-ocean-300",
    ink: "bg-ink text-white border-ink",
  };
  return (
    <div className={`sticker inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 px-3.5 py-2 font-fun text-[15px] font-semibold ${tones[tone]} ${className}`} style={{ transform: `rotate(${r}deg)` }}>
      {children}
    </div>
  );
}

function Thumb({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return <img src={src} alt={alt} width={640} height={900} loading="lazy" decoding="async" className={`block h-auto w-full ${className}`} />;
}

function Heading({ kicker, children, sub, center = true }: { kicker?: string; children: React.ReactNode; sub?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-xl"}>
      {kicker && <div className="mb-3 font-fun text-[17px] font-semibold text-candy-700">{kicker}</div>}
      <h2 className="font-fun text-[40px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink sm:text-[54px]">{children}</h2>
      {sub && <p className="mt-5 text-[18px] leading-relaxed text-ink/65">{sub}</p>}
    </div>
  );
}

// ---------- story rows: product compositions ----------

function ComposerVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      <div className="card3d p-5 shadow-[0_24px_60px_-30px_rgba(197,13,191,.4)]">
        <span className="inline-flex rounded-lg bg-zinc-100 px-2 py-1 text-[12.5px] font-medium text-zinc-600">✉️ Whole email</span>
        <div className="mt-3 flex gap-2.5">
          <div className="relative h-16 w-16 overflow-hidden rounded-xl ring-2 ring-[#EFE3F3]">
            <img src={thumb("event", "playful", "bloom")} alt="" className="absolute -top-2 left-0 w-full" loading="lazy" />
          </div>
          <div className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-xl bg-zinc-50 ring-2 ring-[#EFE3F3]">
            <FileText size={18} className="text-zinc-500" /><span className="text-[10px] font-bold text-zinc-500">PDF</span>
          </div>
        </div>
        <p className="mt-4 font-display text-[16px] leading-relaxed text-ink">
          Invite our community to Builders&apos; Night in SF. Warm and friendly, with an RSVP button. Details are in the brief.
        </p>
        <div className="mt-5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[14px] font-medium text-zinc-500"><Paperclip size={15} /> Attach</span>
          <span className="btn3d btn3d-pink h-10 px-4 text-[14px]">Design it</span>
        </div>
      </div>
      <Sticker tone="blue" r={-6} className="bob absolute -left-6 -top-5 text-[14px]">📄 Reads your PDF</Sticker>
      <Sticker tone="pink" r={5} className="bob absolute -bottom-6 -right-3 text-[14px] [animation-delay:1s]">📸 Uses your photos</Sticker>
    </div>
  );
}

function EditVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[480px]">
      <div className="card3d overflow-hidden">
        {/* Fixed aspect ratio so the selection outline stays on the hero at every width. */}
        <div className="relative aspect-[640/560] overflow-hidden">
          <img src={thumb("launch", "playful", "fernway")} alt="An email being edited" loading="lazy" className="absolute -top-[8%] left-0 w-full" />
          {/* selection outline + tag, like the editor */}
          <div className="absolute inset-x-[5%] top-[18%] h-[61%] rounded-md shadow-[inset_0_0_0_2.5px_#E33AD8]">
            <span className="absolute -top-[26px] left-0 rounded-t-lg bg-candy-600 px-2.5 py-1 font-fun text-[13px] font-semibold text-white">Hero section</span>
          </div>
        </div>
      </div>
      {/* format toolbar, as in the editor */}
      <div className="bob absolute -right-4 top-[6%] hidden items-center sm:flex gap-1 rounded-xl bg-ink p-1.5 shadow-xl [--r:3deg]">
        <span className="grid h-8 w-8 place-items-center rounded-lg text-[15px] font-extrabold text-white">B</span>
        <span className="grid h-8 w-8 place-items-center rounded-lg font-serif text-[16px] italic text-white">I</span>
        <span className="mx-0.5 h-5 w-px bg-white/20" />
        <span className="flex h-8 items-center gap-1.5 rounded-lg bg-candy-600 px-2.5 text-[13px] font-semibold text-white">🔗 Link</span>
      </div>
      <Sticker tone="white" r={-5} className="bob absolute -bottom-5 -left-4 text-[14px] [animation-delay:.8s]">✏️ Click to edit</Sticker>
    </div>
  );
}

function BrandVisual() {
  return (
    <div className="relative mx-auto h-[440px] w-full max-w-[480px]">
      <div className="absolute left-0 top-6 w-[58%] -rotate-3 overflow-hidden rounded-[22px] border-2 border-b-[6px] border-[#EFE3F3] bg-white shadow-xl">
        <Thumb src={thumb("event", "playful", "northwind")} alt="An invitation in light mode" />
      </div>
      <div className="absolute right-0 top-16 w-[58%] rotate-3 overflow-hidden rounded-[22px] border-2 border-b-[6px] border-ink bg-ink shadow-xl">
        <Thumb src={thumb("event", "playful", "northwind", true)} alt="The same invitation in dark mode" />
      </div>
      {/* brand card, as in Branding */}
      <div className="card3d absolute -bottom-2 left-1/2 w-[270px] -translate-x-1/2 p-4">
        <div className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-[4px] bg-[#4F46E5]" /><span className="font-fun text-[16px] font-semibold text-ink">Northwind</span></div>
        <div className="mt-3 flex gap-1.5">
          {["#4F46E5", "#8B5CF6", "#F59E0B", "#0F172A", "#F4F4F5"].map((c) => <span key={c} className="h-8 flex-1 rounded-lg ring-1 ring-black/5" style={{ background: c }} />)}
        </div>
        <div className="mt-3 flex justify-between text-[12.5px] text-zinc-500"><span>Headings · Inter</span><span>☀️ / 🌙</span></div>
      </div>
    </div>
  );
}

function SendVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[480px]">
      <div className="card3d overflow-hidden">
        <div className="flex items-center justify-between bg-ink px-4 py-2.5 text-[13px] font-medium text-white">New message <span className="text-white/50">— ▢ ✕</span></div>
        <div className="space-y-0 border-b-2 border-[#EFE3F3] px-4 text-[13.5px] text-zinc-500">
          <div className="border-b border-zinc-100 py-2">To <span className="ml-2 text-ink">customers@northwind.com</span></div>
          <div className="py-2">Subject <span className="ml-2 text-ink">Workflows is here 🎉</span></div>
        </div>
        <div className="relative h-[300px] overflow-hidden bg-zinc-50 px-6 pt-4">
          <div className="overflow-hidden rounded-t-xl shadow-md"><Thumb src={thumb("launch", "bold", "northwind")} alt="The email pasted into a draft" /></div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-50" />
        </div>
      </div>
      <div className="bob absolute -top-6 right-2 flex items-stretch rounded-full [--r:4deg]">
        <span className="pill-copy flex items-center gap-1.5 rounded-l-full px-4 py-2 text-[14px] font-medium text-ink">
          <Check size={15} className="text-emerald-600" strokeWidth={3} /> Copied for <img src="/brand/gmail.svg" alt="" width={16} height={12} /> Gmail
        </span>
        <span className="pill-export rounded-r-full px-4 py-2 text-[14px] font-medium text-ink">Export</span>
      </div>
      <Sticker tone="blue" r={-4} className="bob absolute -bottom-5 -left-4 text-[14px] [animation-delay:1.2s]">📮 Gmail, Outlook & Apple Mail</Sticker>
    </div>
  );
}

const STORY = [
  { kicker: "1 · Describe", title: <>Say it like you&apos;d say it to a <span className="marker">friend</span>.</>, body: "Type what the email is for. Drop in a brief, a PDF or a few photos and Emolu builds the email from your real details.", tone: "bg-candy-50", Visual: ComposerVisual },
  { kicker: "2 · Edit", title: <>Click anything. Change <span className="marker">everything</span>.</>, body: "Edit words right in the email, make them bold or a link, switch layouts, colors and backgrounds. Or ask AI to redo just one section.", tone: "bg-ocean-50", Visual: EditVisual },
  { kicker: "3 · Brand", title: <>Your brand, on <span className="marker">autopilot</span>.</>, body: "Add your logo, colors and fonts once. Every email follows them, in light mode and in dark mode.", tone: "bg-candy-50", Visual: BrandVisual },
  { kicker: "4 · Send", title: <>From Emolu to inbox in <span className="marker">one click</span>.</>, body: "Copy for Gmail and paste it into a draft, or export clean email HTML for any email tool.", tone: "bg-ocean-50", Visual: SendVisual },
];

const WALL_A = [
  thumb("newsletter", "editorial", "bloom"), thumb("event", "bold", "fernway"), thumb("outreach", "personal", "northwind"),
  thumb("launch", "tech", "northwind"), thumb("newsletter", "elegant", "northwind"), thumb("event", "playful", "bloom"),
];
const WALL_B = [
  thumb("launch", "playful", "fernway"), thumb("newsletter", "classic", "fernway"), thumb("launch", "bold", "bloom", true),
  thumb("outreach", "minimal", "fernway"), thumb("event", "tech", "northwind", true), thumb("newsletter", "playful", "northwind"),
];

const USE_CASES = [
  { emoji: "🚀", title: "Product launches", body: "Big moments that look the part, with a clear call to action.", src: thumb("launch", "bold", "northwind"), alt: "A product launch email" },
  { emoji: "📰", title: "Newsletters", body: "Readable, structured issues your audience looks forward to.", src: thumb("newsletter", "editorial", "bloom"), alt: "A newsletter email" },
  { emoji: "🎟️", title: "Event invitations", body: "Dates, places and an RSVP that's impossible to miss.", src: thumb("event", "playful", "bloom"), alt: "An event invitation email" },
  { emoji: "🤝", title: "Sales & follow-ups", body: "Personal one-to-one emails that still feel crafted.", src: thumb("outreach", "personal", "northwind"), alt: "A sales follow-up email" },
];

const FAQ = [
  { q: "Is Emolu free?", a: "Yes, Emolu is free while it's in beta. There's no signup: open the editor and start designing." },
  { q: "Will it look right in Gmail and Outlook?", a: "Emolu writes email-safe HTML (the table-based kind email apps expect) with styles inlined, and checks text contrast for you. “Copy for Gmail” pastes it into a draft; Export gives you the HTML." },
  { q: "Do I need design or coding skills?", a: "Nope. Describe what you want and Emolu handles the design. Everything else is click-to-edit." },
  { q: "Can I use my own brand?", a: "Yes. Add your logo, colors, fonts and tone of voice in Branding, plus an optional dark-mode palette. Every email follows them." },
  { q: "Which AI does Emolu use?", a: "Claude, by Anthropic. Emolu asks before every AI run, so nothing happens without you." },
  { q: "Where are my emails saved?", a: "In your browser, on your device. Images and files you attach are uploaded so email apps can show them." },
];

// ---------- page ----------

export default function Landing() {
  return (
    <div className="min-h-full overflow-x-clip bg-white font-display text-ink">
      {/* nav */}
      <header className="sticky top-0 z-50 border-b-2 border-[#F6EDF8] bg-white/85 backdrop-blur-xl">
        <nav className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="Emolu home"><Logo /></Link>
          <div className="hidden items-center gap-9 font-fun text-[16.5px] font-medium text-ink/70 md:flex">
            <a href="#how" className="transition hover:text-candy-700">How it works</a>
            <a href="#emails" className="transition hover:text-candy-700">Use cases</a>
            <a href="#faq" className="transition hover:text-candy-700">FAQ</a>
          </div>
          <Link href={APP} className="btn3d btn3d-pink h-11 px-5 text-[16px]">Open editor</Link>
        </nav>
      </header>

      <main>
        {/* hero: words on the left, before → after on the right */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden
            style={{ background: "radial-gradient(38% 50% at 10% 20%, #FFE4FD 0%, transparent 70%), radial-gradient(35% 45% at 92% 30%, #E0FAFF 0%, transparent 70%), radial-gradient(40% 35% at 55% 100%, #FFF4FE 0%, transparent 70%)" }} />
          <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-14 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
            <div className="text-center lg:text-left">
              <Sticker tone="pink" r={-3} className="mb-7 text-[15px]">💌 The AI email designer · free in beta</Sticker>
              <h1 className="font-fun text-[50px] font-semibold leading-[0.98] tracking-[-0.02em] text-ink sm:text-[66px] lg:text-[72px]">
                Emails shouldn&apos;t be{" "}
                <span className="relative inline-block">
                  <span className="relative z-10">boring</span>
                  <svg className="absolute -bottom-2 left-0 z-0 h-4 w-full sm:-bottom-3 sm:h-5" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden>
                    <path d="M3 14 C 50 4, 90 18, 140 9 S 240 4, 297 11" fill="none" stroke="#42A7FF" strokeWidth="6" strokeLinecap="round" />
                  </svg>
                </span>{" "}
                as <span className="inline-block -rotate-3 text-candy-600">fu<span className="text-candy-500">**</span></span>
              </h1>
              <p className="mx-auto mt-8 max-w-[540px] text-[18.5px] leading-relaxed text-ink/65 sm:text-[19.5px] lg:mx-0">
                Emolu turns plain words into beautifully designed, on-brand emails you can edit in place and drop straight into Gmail. No templates. No code. No fuss.
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
                <Link href={APP} className="btn3d btn3d-pink h-14 px-7 text-[19px] font-bold">Start designing, it&apos;s free <ArrowRight size={20} strokeWidth={2.6} /></Link>
                <a href="#demo" className="btn3d btn3d-white h-14 px-7 text-[19px]">Watch it work</a>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-fun text-[15.5px] font-medium text-ink/55 lg:justify-start">
                <span>✓ No signup</span><span>✓ Works in Gmail &amp; Outlook</span><span>✓ Your brand, built in</span>
              </div>
            </div>
            <BeforeAfter />
          </div>
        </section>

        {/* live demo: one sentence in, a designed email out */}
        <section id="demo" className="relative scroll-mt-20 border-t-2 border-[#F6EDF8] bg-white py-24">
          <div className="mx-auto max-w-6xl px-5">
            <Heading kicker="Watch it work" sub="Type what the email is for. Emolu writes it, designs it and brands it.">One sentence in. <span className="marker">A designed email</span> out.</Heading>
          </div>
          <div className="relative mx-auto mt-14 max-w-[920px] px-4">
            <HeroDemo />
            {/* Side stickers only where there's room beside the demo. */}
            <div className="hidden xl:block" aria-hidden>
              <Sticker tone="white" r={-8} className="bob absolute -left-16 top-40">🎨 Designed, not templated</Sticker>
              <Sticker tone="blue" r={7} className="bob absolute -right-20 top-72 [animation-delay:1.4s]">🌙 Dark mode</Sticker>
              <Sticker tone="pink" r={-5} className="bob absolute -right-14 bottom-52 [animation-delay:.7s]">✏️ Edit anything</Sticker>
            </div>
          </div>
        </section>

        {/* wall of emails */}
        <section className="relative overflow-hidden bg-ink py-24 text-white">
          <div className="mx-auto max-w-3xl px-5 text-center">
            <h2 className="font-fun text-[38px] font-semibold leading-[1.05] sm:text-[52px]">Every email here was <span className="text-candy-300">made with Emolu</span>.</h2>
            <p className="mt-4 text-[18px] text-white/60">Launches, newsletters, invites and follow-ups. Any brand, light or dark.</p>
          </div>
          <div className="marquee-wrap mt-14 space-y-6 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
            {[WALL_A, WALL_B].map((row, ri) => (
              <div key={ri} className={`marquee ${ri ? "rev" : ""}`} style={{ ["--dur" as string]: ri ? "70s" : "60s" }}>
                {[...row, ...row].map((src, i) => (
                  <div key={i} className="mx-3 w-[250px] shrink-0 overflow-hidden rounded-[20px] bg-white shadow-[0_20px_40px_-20px_rgba(0,0,0,.6)] ring-1 ring-white/10" style={{ transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}>
                    <img src={src} alt="" width={640} height={900} loading="lazy" decoding="async" className="block h-auto w-full" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* how it works: four story rows */}
        <section id="how" className="scroll-mt-20 py-28">
          <div className="mx-auto max-w-6xl px-5">
            <Heading kicker="How it works" sub="Four steps, about a minute. Really.">From idea to inbox, <span className="marker">the fun way</span>.</Heading>
            <div className="mt-20 space-y-10">
              {STORY.map((s, i) => (
                <Reveal key={s.kicker}>
                  <div className={`grid items-center gap-12 overflow-hidden rounded-[40px] px-7 py-14 sm:px-14 lg:grid-cols-2 ${s.tone}`}>
                    <div className={i % 2 ? "lg:order-2" : ""}>
                      <div className="mb-4 inline-flex rounded-full bg-white px-3.5 py-1 font-fun text-[15px] font-semibold text-candy-700 ring-2 ring-[#EFE3F3]">{s.kicker}</div>
                      <h3 className="font-fun text-[34px] font-semibold leading-[1.08] text-ink sm:text-[44px]">{s.title}</h3>
                      <p className="mt-5 max-w-md text-[18px] leading-relaxed text-ink/65">{s.body}</p>
                    </div>
                    <div className={i % 2 ? "lg:order-1" : ""}><s.Visual /></div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* every kind of email */}
        <section id="emails" className="scroll-mt-20 bg-candy-50 py-28">
          <div className="mx-auto max-w-6xl px-5">
            <Heading kicker="Use cases" sub="Whatever you're sending, Emolu designs it properly: real layouts, considered typography and spacing, and your brand on every pixel.">
              Every kind of email, <span className="marker">beautifully</span> designed.
            </Heading>
            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {USE_CASES.map((u, i) => (
                <Reveal key={u.title} delay={(i % 4) * 80}>
                  <figure className="group">
                    <div className="overflow-hidden rounded-[22px] border-2 border-b-[6px] border-[#EFE3F3] bg-white transition duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-1deg] group-hover:border-candy-300">
                      <div className="h-[320px] overflow-hidden"><Thumb src={u.src} alt={u.alt} /></div>
                    </div>
                    <figcaption className="mt-4 px-1">
                      <div className="font-fun text-[20px] font-semibold text-ink">{u.emoji} {u.title}</div>
                      <div className="mt-1 text-[15px] leading-relaxed text-ink/60">{u.body}</div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="scroll-mt-20 py-28">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <Heading center={false} kicker="FAQ" sub="Still curious? Open the editor and poke around. It's free.">Questions? <span className="marker">Answers.</span></Heading>
              <Plane size={90} className="bob mt-10 hidden [--r:-12deg] lg:block" />
            </div>
            <div className="space-y-4">
              {FAQ.map((f) => (
                <details key={f.q} className="group card3d px-6 py-5 open:border-candy-300">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-fun text-[19px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-candy-100 text-candy-700 transition group-open:rotate-45 group-open:bg-candy-500 group-open:text-white"><Plus size={18} strokeWidth={3} /></span>
                  </summary>
                  <p className="mt-3 pr-12 text-[16.5px] leading-relaxed text-ink/65">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* final CTA */}
        <section className="px-4 pb-24">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[44px] bg-candy-500 px-6 py-24 text-center">
            <div className="pointer-events-none absolute inset-0" aria-hidden
              style={{ background: "radial-gradient(40% 60% at 10% 10%, #FF9BF8 0%, transparent 70%), radial-gradient(45% 70% at 95% 100%, #42A7FF 0%, transparent 65%)" }} />
            {/* clouds */}
            <div className="pointer-events-none absolute -left-10 bottom-8 h-24 w-56 rounded-full bg-white/25 blur-[2px]" aria-hidden />
            <div className="pointer-events-none absolute right-16 top-10 h-16 w-40 rounded-full bg-white/25 blur-[2px]" aria-hidden />
            <Plane size={84} className="bob absolute left-[12%] top-14 hidden drop-shadow-[0_8px_0_rgba(0,0,0,.08)] [--r:-10deg] md:block" />
            <div className="relative">
              <h2 className="mx-auto max-w-3xl font-fun text-[44px] font-bold leading-[1.0] text-white sm:text-[68px]">Your next email is one sentence away.</h2>
              <p className="mx-auto mt-5 max-w-lg text-[19px] text-white/85">Free while in beta. No signup, no credit card.</p>
              <Link href={APP} className="btn3d btn3d-white mt-10 h-14 px-8 text-[19px] font-bold">Start designing <ArrowRight size={20} strokeWidth={2.6} /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-[#F6EDF8]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-10 font-fun text-[15.5px] text-ink/55 sm:flex-row">
          <div className="flex items-center gap-3"><Logo className="h-[32px]" /> <span>Made with 💌</span></div>
          <div className="flex items-center gap-7">
            <a href="#how" className="hover:text-candy-700">How it works</a>
            <a href="#emails" className="hover:text-candy-700">Use cases</a>
            <a href="#faq" className="hover:text-candy-700">FAQ</a>
            <Link href={APP} className="font-semibold text-ink hover:text-candy-700">Open editor</Link>
          </div>
          <div>© 2026 Emolu</div>
        </div>
      </footer>
    </div>
  );
}
