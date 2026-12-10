"use client";
/* eslint-disable @next/next/no-img-element -- static WebP thumbnails of real renders */

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Plane } from "./Plane";

type Brand = { name: string; domain: string; after: string };

/**
 * Each kind of email, for three (fictional) brands: the plain version people send today and
 * the same email designed by Emolu. Plain copy mirrors the designed email's content.
 */
const JOURNEYS: { tab: string; subject: string; plain: (b: Brand) => string[]; brands: Brand[] }[] = [
  {
    tab: "🚀 Product launch",
    subject: "Workflows is here",
    plain: (b) => [
      "Hi there,",
      "Workflows is now live! It turns the steps your team repeats every day into automations that run on their own.",
      "- Triggers: start a workflow from a form, a deal stage or a schedule\n- 40+ actions: send emails, update records, post to Slack\n- Guardrails: approvals and audit logs on every run",
      `Try it free: https://${b.domain}/workflows`,
      `Thanks,\nThe ${b.name} team`,
    ],
    brands: [
      { name: "Northwind", domain: "northwind.com", after: "/showcase/launch-bold-northwind.webp" },
      { name: "Fernway", domain: "fernway.com", after: "/showcase/launch-playful-fernway.webp" },
      { name: "Bloom & Co", domain: "bloomandco.com", after: "/showcase/launch-editorial-bloom.webp" },
    ],
  },
  {
    tab: "📰 Newsletter",
    subject: "The March Edit",
    plain: (b) => [
      "Hi there,",
      "We spent March fixing the things you told us were almost right: faster search, calmer notifications and a faster editor.",
      "1. Search now ranks by what you open most\n2. Quiet hours pause notifications after work\n3. Typing latency is down 60%",
      "One lesson: fewer, finished things beat many half-done ones.",
      `Until next month,\nMaya at ${b.name}`,
    ],
    brands: [
      { name: "Northwind", domain: "northwind.com", after: "/showcase/newsletter-elegant-northwind.webp" },
      { name: "Bloom & Co", domain: "bloomandco.com", after: "/showcase/newsletter-editorial-bloom.webp" },
      { name: "Fernway", domain: "fernway.com", after: "/showcase/newsletter-classic-fernway.webp" },
    ],
  },
  {
    tab: "🎟️ Event invite",
    subject: "You're invited: Builders' Night",
    plain: (b) => [
      "Hi everyone,",
      "You're invited to Builders' Night in San Francisco: live demos, honest talks and dinner.",
      "When: Thursday, March 12, 6–9 PM\nWhere: The Foundry, 500 Howard St",
      `Only 60 seats, so RSVP here: https://${b.domain}/rsvp`,
      `See you there,\nThe ${b.name} team`,
    ],
    brands: [
      { name: "Northwind", domain: "northwind.com", after: "/showcase/event-playful-northwind.webp" },
      { name: "Fernway", domain: "fernway.com", after: "/showcase/event-bold-fernway.webp" },
      { name: "Bloom & Co", domain: "bloomandco.com", after: "/showcase/event-playful-bloom.webp" },
    ],
  },
  {
    tab: "🤝 Sales follow-up",
    subject: "Quick question about onboarding at Acme",
    plain: (b) => [
      "Hi Jordan,",
      "Congrats on doubling the customer success team this year. Teams growing that fast usually hit the same wall: setup takes days.",
      "We helped Lumen cut onboarding from 9 days to 2 by automating those steps.",
      "Worth a 20-minute call next week?",
      `Best,\nSam, ${b.name}`,
    ],
    brands: [
      { name: "Northwind", domain: "northwind.com", after: "/showcase/outreach-personal-northwind.webp" },
      { name: "Fernway", domain: "fernway.com", after: "/showcase/outreach-minimal-fernway.webp" },
      { name: "Bloom & Co", domain: "bloomandco.com", after: "/showcase/outreach-classic-bloom.webp" },
    ],
  },
];

const BEFORE_MS = 2200; // plain emails on show
const SCAN_MS = 3200; // scanners run (with a small stagger)
const AFTER_MS = 5200; // designed emails on show

/** The plain-text email, sized to its panel so it scales like the images. */
function PlainEmail({ lines, from, subject }: { lines: string[]; from: string; subject: string }) {
  return (
    <div className="h-full bg-white px-[8%] py-[7%] text-left font-[Arial,Helvetica,sans-serif] text-[4.3cqw] leading-[1.5] text-[#222]">
      <div className="border-b border-zinc-200 pb-[3cqw] text-[3.8cqw] text-zinc-500">
        <div><b className="font-semibold text-zinc-700">From:</b> {from}</div>
        <div className="truncate"><b className="font-semibold text-zinc-700">Subject:</b> {subject}</div>
      </div>
      {lines.map((p, i) => (
        <p key={i} className="mt-[3.6cqw] whitespace-pre-line">
          {p.split(/(https?:\/\/\S+)/).map((part, k) => (/^https?:/.test(part) ? <span key={k} className="text-[#1a0dab] underline">{part}</span> : part))}
        </p>
      ))}
    </div>
  );
}

/**
 * "Before → after": three plain emails of the chosen kind, then scanners sweep all three and
 * they come out designed in each brand. Cycles through kinds of email; tabs jump between them.
 */
export function EmailJourney() {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"before" | "scan" | "after">("before");
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0); // restarts the CSS animations
  const j = JOURNEYS[idx]!;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { const t = setTimeout(() => setPhase("after"), 0); return () => clearTimeout(t); }
    const timers = [
      setTimeout(() => setPhase("scan"), BEFORE_MS),
      setTimeout(() => setPhase("after"), BEFORE_MS + SCAN_MS),
    ];
    if (!paused) timers.push(setTimeout(() => { setPhase("before"); setIdx((x) => (x + 1) % JOURNEYS.length); setRound((r) => r + 1); }, BEFORE_MS + SCAN_MS + AFTER_MS));
    return () => timers.forEach(clearTimeout);
  }, [idx, paused, round]);

  const pick = (i: number) => { setPaused(true); setPhase("before"); setIdx(i); setRound((r) => r + 1); };
  const after = phase === "after";

  return (
    <div className="relative">
      {/* The promise, slapped onto the card the moment the scanners start. */}
      <div key={`slap-${round}`} className={`pointer-events-none absolute left-1/2 top-0 z-20 hidden -translate-x-1/2 -translate-y-1/2 sm:block ${phase === "before" ? "slap-wait" : "slap-in"}`} aria-hidden={phase === "before"}>
        <div className="slap-sticker relative flex items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-b-4 border-ink bg-white px-4 py-2 font-fun text-[16px] font-semibold text-ink shadow-[0_10px_24px_-10px_rgba(29,17,53,.45)]">
          <span className="slap-hand inline-block text-[22px] leading-none">🖐️</span>
          We slap your branding, taste &amp; voice over generic text emails
          {/* impact lines */}
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`slap-line slap-line-${i}`} />)}
        </div>
      </div>
      <div key={`card-${round}`} className={`${phase !== "before" ? "slap-jolt" : ""} overflow-hidden rounded-[30px] border-2 border-[#EFE3F3] bg-white shadow-[0_40px_90px_-40px_rgba(197,13,191,.45)]`}>
        {/* status bar */}
        <div className="flex items-center gap-3 border-b-2 border-[#EFE3F3] bg-candy-50 px-5 py-4 sm:px-7" aria-live="polite">
          <div key={after ? "after" : "before"} className="ej-status min-w-0 flex-1 truncate font-fun text-[18px] font-semibold text-ink sm:text-[21px]">
            {after ? <>Your emails <span className="text-candy-500">after</span> using Emolu ✨</> : <>Your emails <span className="text-candy-500">before</span> Emolu<span className="ej-dots" /></>}
          </div>
          <span className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 font-fun text-[14px] font-semibold transition-colors ${after ? "bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]" : "bg-candy-500 text-white shadow-[0_3px_0_0_#C50DBF]"}`}>
            {after ? <><Check size={15} strokeWidth={3} /> Designed</> : <><Loader2 size={14} className="animate-spin" /> {phase === "scan" ? "Designing" : "Loading"}</>}
          </span>
        </div>

        {/* three emails of the chosen kind */}
        <div key={round} className={`grid gap-5 bg-[repeating-linear-gradient(-35deg,#FFF7FE_0_23px,#FFFFFF_23px_46px)] px-5 pb-6 pt-6 sm:grid-cols-3 sm:px-7 sm:pb-28 ${phase !== "before" ? "ej-run" : ""}`}>
          {j.brands.map((b, i) => (
            <div key={b.name} className={i > 0 ? "hidden sm:block" : ""}>
              <div className="relative aspect-[640/900] overflow-hidden rounded-[22px] border border-[#E0E0E0] bg-white [container-type:inline-size]">
                <img src={b.after} alt={`${j.tab.replace(/^\S+\s/, "")} email for ${b.name}, designed by Emolu`} width={640} height={900} className="absolute inset-0 h-full w-full object-cover object-top" />
                <div className="ej-plain absolute inset-0" style={{ animationDelay: `${0.15 + i * 0.25}s` }}>
                  <PlainEmail lines={j.plain(b)} from={b.name} subject={j.subject} />
                </div>
                <div className="ej-scan pointer-events-none absolute inset-x-0 top-0" style={{ animationDelay: `${0.15 + i * 0.25}s` }} aria-hidden>
                  <div className="absolute inset-x-0 -top-20 h-20 bg-gradient-to-b from-transparent to-candy-300/30" />
                  <div className="h-[3px] w-full bg-gradient-to-r from-candy-500 via-[#C084FC] to-ocean-500 shadow-[0_0_16px_4px_rgba(245,85,234,.55),0_0_30px_8px_rgba(66,167,255,.35)]" />
                  <div className="absolute right-2 top-[-15px]"><Plane size={30} className="-scale-x-100" /></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* kinds of email: under the card on phones, on its bottom edge from sm */}
      <div className="relative mt-4 flex justify-center sm:absolute sm:inset-x-0 sm:bottom-6 sm:mt-0 sm:px-4">
        <div className="flex flex-wrap justify-center gap-1.5 rounded-[28px] border-2 border-[#EFE3F3] bg-white p-1.5 shadow-lg">
          {JOURNEYS.map((x, i) => (
            <button key={x.tab} type="button" aria-pressed={i === idx} onClick={() => pick(i)}
              className={`rounded-full px-3.5 py-1.5 font-fun text-[14px] font-semibold transition ${i === idx ? "bg-candy-500 text-white shadow-[0_3px_0_0_#C50DBF]" : "text-ink/65 hover:bg-candy-50"}`}>
              {x.tab}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
