/* eslint-disable @next/next/no-img-element -- static WebP thumbnails and SVGs from /public */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, FileText, Paperclip, Plus } from "lucide-react";
import { EmailJourney } from "@/components/landing/EmailJourney";
import { HeroSky } from "@/components/landing/HeroSky";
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

// ---------- why Emolu ----------

type Mark = "yes" | "no" | "part";
const ALTERNATIVES = [
  { name: "Plain-text email", emoji: "📝" },
  { name: "Drag & drop builders", emoji: "🧱" },
  { name: "Hiring a designer", emoji: "🧑‍🎨" },
  { name: "Generic AI chat", emoji: "💬" },
];
/** Each row: the four alternatives (with a short reason when it's "part"), then Emolu. */
const COMPARE: { label: string; marks: [Mark, string?][] }[] = [
  { label: "Looks professionally designed", marks: [["no"], ["part", "if you're a designer"], ["yes"], ["no"]] },
  { label: "Your brand on every email, automatically", marks: [["no"], ["part", "after template setup"], ["yes"], ["no"]] },
  { label: "Ready in about a minute", marks: [["yes"], ["no", "hours"], ["no", "days"], ["part", "words only"]] },
  { label: "Writes the copy with you", marks: [["no"], ["no"], ["no"], ["yes"]] },
  { label: "Edit anything with a click", marks: [["yes"], ["part", "drag & drop"], ["no", "send revisions"], ["no", "re-prompt"]] },
  { label: "Holds up in Gmail & Outlook", marks: [["yes"], ["yes"], ["part", "depends on the build"], ["part", "pasted HTML breaks"]] },
];

const HELPS = [
  { emoji: "🚀", who: "Founders & small teams", title: "No designer? No problem.", body: "Launches, product updates and investor notes that look like a much bigger company sent them.", instead: "Instead of plain text nobody reads" },
  { emoji: "📣", who: "Marketers", title: "From brief to on-brand email in minutes.", body: "Drop in the brief or PDF, get a designed campaign in your brand, then tweak any word, color or layout.", instead: "Instead of an afternoon in a template builder" },
  { emoji: "🤝", who: "Sales & customer success", title: "Personal, but polished.", body: "Follow-ups, onboarding and renewal emails that read like a person wrote them and look like your brand.", instead: "Instead of copy-pasting the same tired template" },
];

function MarkCell({ m, why, emolu = false }: { m: Mark; why?: string; emolu?: boolean }) {
  const chip = {
    yes: emolu ? "bg-candy-500 text-white shadow-[0_3px_0_0_#C50DBF]" : "bg-emerald-100 text-emerald-700",
    no: "bg-zinc-100 text-zinc-400",
    part: "bg-amber-100 text-amber-700",
  }[m];
  const label = { yes: "Yes", no: "No", part: "Partly" }[m];
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={`grid h-8 w-8 place-items-center rounded-full font-fun text-[16px] font-bold ${chip}`} aria-label={label} role="img">
        {m === "yes" ? "✓" : m === "no" ? "✕" : <span className="text-[20px] leading-none">~</span>}
      </span>
      {why && <span className="text-center text-[11.5px] leading-tight text-ink/45">{why}</span>}
    </div>
  );
}

// Placeholder plans: shown as a preview until pricing is decided.
const PLANS = [
  { name: "Starter", price: "$0", per: "free in beta", blurb: "For trying Emolu and the occasional email.", features: ["20 AI designs a month", "Click-to-edit everything", "Copy for Gmail & HTML export", "1 brand"], cta: "Start free", featured: false },
  { name: "Pro", price: "$12", per: "per month", blurb: "For founders and marketers who send every week.", features: ["Unlimited AI designs", "Images, videos & PDFs in AI edits", "Brand kit with dark mode", "Up to 3 brands"], cta: "Get Pro", featured: true },
  { name: "Team", price: "$29", per: "per month, 5 seats", blurb: "For teams that share brands and emails.", features: ["Everything in Pro", "Shared brands & emails", "Comments & approvals", "Priority support"], cta: "Talk to us", featured: false },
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
          <div className="hidden items-center gap-9 font-display text-[15px] text-ink/70 md:flex">
            <a href="#how" className="transition hover:text-candy-700">How it works</a>
            <a href="#why" className="transition hover:text-candy-700">Why Emolu</a>
            <a href="#faq" className="transition hover:text-candy-700">FAQs</a>
            <a href="#pricing" className="transition hover:text-candy-700">Pricing</a>
          </div>
          {/* No accounts yet: Login opens the editor for now. */}
          <Link href={APP} className="pill-press pill-export pill-solo rounded-full px-6 py-2 font-display text-[15px] font-medium text-ink">Login</Link>
        </nav>
      </header>

      <main>
        {/* hero: the sky (Frame 14) — rays, rising sun, drifting clouds */}
        <section className="relative isolate min-h-[640px] overflow-hidden sm:aspect-[1918/1049] sm:min-h-[600px] lg:max-h-[860px] lg:w-full">
          <HeroSky />
          <div className="relative z-10 mx-auto max-w-4xl px-5 pt-16 text-center sm:pt-24 lg:pt-28">
            <h1 className="font-fun text-[38px] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px] lg:text-[60px]">
              {/* Two balanced lines: "Emails shouldn't be" / "boring as fu**". */}
              Emails shouldn&apos;t be<br />
              <span className="relative inline-block">
                <span className="relative z-10">boring</span>
                <svg className="absolute -bottom-2 left-0 z-0 h-4 w-full sm:-bottom-3 sm:h-5" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden>
                  <path d="M3 14 C 50 4, 90 18, 140 9 S 240 4, 297 11" fill="none" stroke="#42A7FF" strokeWidth="6" strokeLinecap="round" />
                </svg>
              </span>{" "}
              as <span className="inline-block -rotate-3 text-candy-600">fu<span className="text-candy-500">**</span></span>
            </h1>
            <p className="mx-auto mt-6 max-w-[560px] text-[17px] leading-relaxed text-ink/70 sm:text-[18.5px]">
              Emolu turns plain words into beautifully designed, on-brand emails you can edit in place and drop straight into Gmail. No templates. No code. No fuss.
            </p>
            <Link href={APP} className="pill-press pill-copy pill-solo mt-9 inline-flex items-center gap-2 rounded-full px-6 py-3 font-display text-[16px] font-medium text-ink">
              Design my Email <ArrowRight size={17} />
            </Link>
          </div>
        </section>

        {/* your emails before Emolu → after */}
        <section id="demo" className="relative scroll-mt-20 bg-[#FFE8FE] pb-28 pt-6">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="mb-8 font-fun text-[34px] font-semibold leading-tight text-ink sm:text-[44px]">
              Your emails <span className="text-candy-500">before</span> Emolu…
            </h2>
            <div className="relative">
              <EmailJourney />
              <div className="hidden xl:block" aria-hidden>
                <Sticker tone="white" r={-4} className="bob absolute left-[31%] top-40 z-10">🎨 Designed, not templated</Sticker>
                <Sticker tone="blue" r={6} className="bob absolute -right-16 top-[46%] z-10 [animation-delay:1.4s]">🌙 Dark mode</Sticker>
                <Sticker tone="pink" r={-6} className="bob absolute -left-24 bottom-28 z-10 [animation-delay:.7s]">✏️ Edit anything</Sticker>
              </div>
            </div>
          </div>
        </section>

        {/* why Emolu */}
        <section id="why" className="scroll-mt-20 bg-ocean-50 py-28">
          <div className="mx-auto max-w-6xl px-5">
            <Heading kicker="Why Emolu" sub="Emolu does the designer's job, the developer's job and the copywriter's first draft, while you stay in charge of every detail.">
              Great emails used to take a designer, a developer and <span className="marker">an afternoon</span>.
            </Heading>

            {/* the usual ways vs Emolu */}
            <Reveal className="mt-16">
              <div className="card3d hidden overflow-hidden md:block">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">How Emolu compares with the usual ways of making an email</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="w-[230px] bg-white px-6 pb-5 pt-10 align-bottom font-fun text-[15px] font-semibold text-ink/50">The usual ways →</th>
                      {ALTERNATIVES.map((a) => (
                        <th key={a.name} scope="col" className="px-3 pb-5 pt-10 text-center align-bottom">
                          <div className="text-[26px] leading-none">{a.emoji}</div>
                          <div className="mt-2 font-fun text-[15px] font-semibold leading-tight text-ink/70">{a.name}</div>
                        </th>
                      ))}
                      <th scope="col" className="relative w-[150px] bg-candy-50 px-3 pb-5 pt-10 text-center align-bottom">
                        <span className="absolute left-1/2 top-3 -translate-x-1/2 rotate-[-4deg] whitespace-nowrap rounded-xl border-2 border-b-4 border-candy-700 bg-candy-500 px-2.5 py-0.5 font-fun text-[13px] font-bold text-white">The new way</span>
                        <Plane size={30} className="mx-auto" />
                        <div className="mt-2 font-fun text-[18px] font-bold text-candy-700">Emolu</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE.map((r, ri) => (
                      <tr key={r.label} className="border-t-2 border-[#F4ECF6]">
                        <th scope="row" className="bg-white px-6 py-4 font-fun text-[16.5px] font-semibold leading-snug text-ink">{r.label}</th>
                        {r.marks.map(([m, why], i) => (
                          <td key={i} className="px-3 py-4 align-top"><MarkCell m={m} why={why} /></td>
                        ))}
                        <td className={`bg-candy-50 px-3 py-4 align-top ${ri === COMPARE.length - 1 ? "rounded-b-none" : ""}`}><MarkCell m="yes" emolu /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* phones: one card per point, Emolu first, the usual ways underneath */}
              <div className="space-y-3 md:hidden">
                {COMPARE.map((r) => (
                  <div key={r.label} className="card3d p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-fun text-[17px] font-semibold leading-snug text-ink">{r.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-candy-50 py-1 pl-2 pr-1 font-fun text-[13px] font-bold text-candy-700">Emolu <span className="grid h-6 w-6 place-items-center rounded-full bg-candy-500 text-[13px] text-white">✓</span></span>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-1 border-t-2 border-[#F4ECF6] pt-3">
                      {r.marks.map(([m], i) => (
                        <div key={i} className="flex flex-col items-center gap-1" title={ALTERNATIVES[i]!.name}>
                          <span className="text-[16px] leading-none" aria-hidden>{ALTERNATIVES[i]!.emoji}</span>
                          <span className={`grid h-6 w-6 place-items-center rounded-full font-fun text-[13px] font-bold ${m === "yes" ? "bg-emerald-100 text-emerald-700" : m === "no" ? "bg-zinc-100 text-zinc-400" : "bg-amber-100 text-amber-700"}`}
                            role="img" aria-label={`${ALTERNATIVES[i]!.name}: ${m === "yes" ? "yes" : m === "no" ? "no" : "partly"}`}>{m === "yes" ? "✓" : m === "no" ? "✕" : "~"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                <p className="pt-1 text-center text-[12.5px] text-ink/45">📝 Plain text · 🧱 Builders · 🧑‍🎨 Designer · 💬 AI chat</p>
              </div>
            </Reveal>

            {/* who it helps */}
            <div className="mt-20 text-center font-fun text-[26px] font-semibold text-ink sm:text-[32px]">Where Emolu helps</div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {HELPS.map((h, i) => (
                <Reveal key={h.who} delay={i * 90}>
                  <div className="card3d flex h-full flex-col p-7 transition duration-300 hover:-translate-y-1 hover:rotate-[-0.6deg]">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-candy-100 text-[24px]">{h.emoji}</span>
                      <span className="font-fun text-[15px] font-semibold uppercase tracking-[0.06em] text-candy-700">{h.who}</span>
                    </div>
                    <h3 className="mt-5 font-fun text-[25px] font-semibold leading-[1.15] text-ink">{h.title}</h3>
                    <p className="mt-3 flex-1 text-[16px] leading-relaxed text-ink/65">{h.body}</p>
                    <div className="mt-6 flex items-start gap-2 self-start rounded-xl bg-zinc-100 px-3 py-2 text-[14px] leading-snug text-zinc-600">
                      <span aria-hidden>🙅</span><span className="line-through decoration-candy-400 decoration-[1.5px]">{h.instead}</span>
                    </div>
                  </div>
                </Reveal>
              ))}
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

        {/* pricing (placeholder) */}
        <section id="pricing" className="scroll-mt-20 py-28">
          <div className="mx-auto max-w-6xl px-5">
            <Heading kicker="Pricing" sub="Start free. Upgrade when Emolu becomes part of your week.">Simple plans, <span className="marker">no surprises</span>.</Heading>
            <div className="mt-16 grid items-stretch gap-6 md:grid-cols-3">
              {PLANS.map((pl, i) => (
                <Reveal key={pl.name} delay={i * 90} className="h-full">
                  <div className={`relative flex h-full flex-col rounded-[28px] border-2 border-b-[6px] p-7 ${pl.featured ? "border-candy-500 bg-candy-50" : "border-[#EFE3F3] bg-white"}`}>
                    {pl.featured && <span className="absolute -top-4 left-1/2 -translate-x-1/2 rotate-[-3deg] whitespace-nowrap rounded-xl border-2 border-b-4 border-candy-700 bg-candy-500 px-3 py-0.5 font-fun text-[14px] font-bold text-white">Most popular</span>}
                    <div className="font-fun text-[22px] font-semibold text-ink">{pl.name}</div>
                    <p className="mt-1 text-[15px] text-ink/60">{pl.blurb}</p>
                    <div className="mt-6 flex items-baseline gap-2"><span className="font-fun text-[48px] font-bold leading-none text-ink">{pl.price}</span><span className="text-[14px] text-ink/50">{pl.per}</span></div>
                    <ul className="mt-6 flex-1 space-y-3">
                      {pl.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-[15.5px] text-ink/75">
                          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${pl.featured ? "bg-candy-500 text-white" : "bg-candy-100 text-candy-700"}`}>✓</span>{f}
                        </li>
                      ))}
                    </ul>
                    <Link href={APP} className={`btn3d mt-8 h-12 px-6 text-[16px] ${pl.featured ? "btn3d-pink" : "btn3d-white"}`}>{pl.cta}</Link>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-center text-[13px] text-ink/45">Pricing preview: plans and prices may change before launch. Emolu is free while in beta.</p>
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
            <a href="#pricing" className="hover:text-candy-700">Pricing</a>
            <Link href={APP} className="font-semibold text-ink hover:text-candy-700">Open editor</Link>
          </div>
          <div>© 2026 Emolu</div>
        </div>
      </footer>
    </div>
  );
}
